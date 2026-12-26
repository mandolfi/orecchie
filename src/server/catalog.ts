import "server-only";
import { eq, inArray, sql } from "drizzle-orm";
import { books, seedBooks } from "@/db/schema";
import type { UserTx } from "@/db/with-user";
import { dedupeKey, fromGoogle, fromOpenLibrary, ISO_TO_OL, type CatalogBook } from "@/domain/catalog-map";
import { sortByLanguage } from "@/domain/languages";
import type { Seed } from "@/domain/seeds";

/*
 * Catalogo libri: Google Books (se c'è GOOGLE_BOOKS_API_KEY) e Open Library.
 * Ogni risultato finisce nella tabella condivisa `books`, così l'interfaccia
 * lavora sempre con id nostri e i dati non arrivano mai dal browser.
 */

export type Book = typeof books.$inferSelect;

const TIMEOUT = 8000;

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT), headers: { "User-Agent": "Orecchie/1.0 (reading list)" } });
  if (!res.ok) throw new Error(`Catalogo: ${res.status} su ${new URL(url).host}`);
  return res.json();
}

async function searchGoogle(q: string, lang: string | null, max = 20): Promise<CatalogBook[]> {
  const key = process.env.GOOGLE_BOOKS_API_KEY;
  if (!key) return [];
  const params = new URLSearchParams({ q, maxResults: String(max), printType: "books", key });
  if (lang) params.set("langRestrict", lang);
  const data = (await getJson(`https://www.googleapis.com/books/v1/volumes?${params}`)) as { items?: unknown[] };
  return (data.items ?? []).map((v) => fromGoogle(v as Parameters<typeof fromGoogle>[0])).filter((b): b is CatalogBook => b !== null);
}

async function searchOpenLibrary(q: string, langs: readonly string[], max = 20): Promise<CatalogBook[]> {
  const params = new URLSearchParams({
    q,
    limit: String(max),
    fields: "key,title,subtitle,author_name,first_publish_year,cover_i,language,subject,isbn,number_of_pages_median",
  });
  const ol = ISO_TO_OL[langs[0] ?? ""];
  if (ol) params.set("lang", langs[0]);
  const data = (await getJson(`https://openlibrary.org/search.json?${params}`)) as { docs?: unknown[] };
  return (data.docs ?? []).map((d) => fromOpenLibrary(d as Parameters<typeof fromOpenLibrary>[0], langs)).filter((b): b is CatalogBook => b !== null);
}

/** Cerca nei cataloghi e restituisce i risultati (già salvati in `books`), prima nelle lingue preferite. */
export async function searchCatalog(tx: UserTx, query: string, langs: readonly string[], max = 20): Promise<Book[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const settled = await Promise.allSettled([
    searchGoogle(q, langs[0] ?? null, max),
    langs.length > 1 ? searchGoogle(q, null, max) : Promise.resolve([]),
    searchOpenLibrary(q, langs, max),
  ]);
  const found = settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  if (found.length === 0 && settled.every((r) => r.status === "rejected")) {
    throw new CatalogUnavailable();
  }
  // Stesso libro da più fonti: si tiene la prima versione con copertina.
  const unique = new Map<string, CatalogBook>();
  for (const b of found) {
    const k = dedupeKey(b);
    const prev = unique.get(k);
    if (!prev || (!prev.coverUrl && b.coverUrl) || (prev.language !== langs[0] && b.language === langs[0])) unique.set(k, b);
  }
  const sorted = sortByLanguage([...unique.values()], langs).slice(0, max);
  return saveBooks(tx, sorted);
}

export class CatalogUnavailable extends Error {
  constructor() {
    super("Catalogo non raggiungibile.");
  }
}

/** Salva (o aggiorna) i libri del catalogo e li restituisce nello stesso ordine. */
export async function saveBooks(tx: UserTx, list: readonly CatalogBook[]): Promise<Book[]> {
  if (list.length === 0) return [];
  const rows = await tx
    .insert(books)
    .values(list.map((b) => ({ ...b })))
    .onConflictDoUpdate({
      target: [books.source, books.sourceId],
      set: {
        title: sql`excluded.title`,
        coverUrl: sql`coalesce(excluded.cover_url, ${books.coverUrl})`,
        description: sql`coalesce(excluded.description, ${books.description})`,
        categories: sql`excluded.categories`,
        genre: sql`excluded.genre`,
      },
    })
    .returning();
  const byKey = new Map(rows.map((r) => [`${r.source}:${r.sourceId}`, r]));
  return list.map((b) => byKey.get(`${b.source}:${b.sourceId}`)!).filter(Boolean);
}

/** Libro inserito a mano (non trovato nei cataloghi). */
export async function saveManualBook(tx: UserTx, b: { title: string; author: string; genre: CatalogBook["genre"]; language: string | null }): Promise<Book> {
  const [row] = await tx
    .insert(books)
    .values({
      source: "manuale",
      sourceId: crypto.randomUUID(),
      title: b.title,
      authors: b.author ? [b.author] : [],
      genre: b.genre,
      language: b.language,
    })
    .returning();
  return row;
}

/** Trova un libro preciso (titolo + autore), per verificare i consigli dell'AI. */
export async function findBook(tx: UserTx, title: string, author: string, langs: readonly string[]): Promise<Book | null> {
  const q = process.env.GOOGLE_BOOKS_API_KEY ? `intitle:${title} inauthor:${author}` : `${title} ${author}`;
  const results = await searchCatalog(tx, q, langs, 5).catch(() => []);
  const want = dedupeKey({ title, authors: [author] }).split("|")[1];
  return results.find((b) => dedupeKey(b).split("|")[1] === want) ?? results[0] ?? null;
}

/**
 * Il libro corrispondente a un titolo del quiz, nella lingua indicata. Si cerca nel catalogo una volta;
 * se il catalogo non risponde si crea una scheda senza copertina, che verrà completata al prossimo tentativo.
 */
export async function resolveSeed(tx: UserTx, seed: Seed, lang: "it" | "en" | "de"): Promise<Book> {
  const seedKey = `${seed.key}:${lang}`;
  const [cached] = await tx
    .select({ book: books })
    .from(seedBooks)
    .innerJoin(books, eq(books.id, seedBooks.bookId))
    .where(eq(seedBooks.seedKey, seedKey));
  if (cached?.book.coverUrl) return cached.book;

  const title = seed.title[lang];
  const q = process.env.GOOGLE_BOOKS_API_KEY ? `intitle:${title} inauthor:${seed.author}` : `${title} ${seed.author}`;
  const settled = await Promise.allSettled([searchGoogle(q, lang, 5), searchOpenLibrary(q, [lang], 5)]);
  for (const r of settled) if (r.status === "rejected") console.warn(`Copertina ${seedKey}: catalogo in errore`, String(r.reason));
  const found = settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const lastName = dedupeKey({ title, authors: [seed.author] }).split("|")[1];
  const sameAuthor = (b: CatalogBook) => dedupeKey(b).split("|")[1] === lastName;
  const best =
    found.find((b) => b.coverUrl && b.language === lang && sameAuthor(b)) ?? found.find((b) => b.coverUrl && sameAuthor(b));

  if (!best) {
    console.warn(`Copertina ${seedKey}: nessun risultato con copertina (${found.length} risultati)`);
    if (cached) return cached.book;
    // Catalogo muto: scheda minima, così il libro può comunque finire nella libreria.
    const [row] = await tx
      .insert(books)
      .values({ source: "seed", sourceId: seedKey, title, authors: [seed.author], genre: seed.genre, language: lang })
      .onConflictDoUpdate({ target: [books.source, books.sourceId], set: { title } })
      .returning();
    await tx.insert(seedBooks).values({ seedKey, bookId: row.id }).onConflictDoNothing();
    return row;
  }
  // Il genere del quiz è affidabile: ha la precedenza su quello dedotto dalle categorie.
  const [row] = await saveBooks(tx, [{ ...best, genre: seed.genre }]);
  await tx
    .insert(seedBooks)
    .values({ seedKey, bookId: row.id })
    .onConflictDoUpdate({ target: seedBooks.seedKey, set: { bookId: row.id } });
  return row;
}

export async function getBooks(tx: UserTx, ids: readonly string[]): Promise<Book[]> {
  if (ids.length === 0) return [];
  return tx.select().from(books).where(inArray(books.id, [...ids]));
}

/**
 * La trama di un libro. Se manca (tipico dei risultati di Open Library) la si cerca una volta:
 * prima su Google Books nella lingua dell'edizione, poi nella scheda dell'opera su Open Library.
 */
export async function ensureDescription(tx: UserTx, book: Book): Promise<Book> {
  if (book.description) return book;
  let description: string | null = null;
  try {
    const author = book.authors[0] ?? "";
    const q = `intitle:${book.title} ${author ? `inauthor:${author}` : ""}`.trim();
    const want = dedupeKey(book).split("|")[1];
    const found = (await searchGoogle(q, book.language, 5)).filter((b) => b.description && (!want || dedupeKey(b).split("|")[1] === want));
    description = found[0]?.description ?? null;
    if (!description && book.source === "openlibrary") {
      const work = (await getJson(`https://openlibrary.org/works/${encodeURIComponent(book.sourceId)}.json`)) as {
        description?: string | { value?: string };
      };
      const d = typeof work.description === "string" ? work.description : work.description?.value;
      description = d?.slice(0, 4000) || null;
    }
  } catch (e) {
    console.warn(`Trama non trovata per ${book.id}`, String(e));
  }
  if (!description) return book;
  await tx.update(books).set({ description }).where(eq(books.id, book.id));
  return { ...book, description };
}
