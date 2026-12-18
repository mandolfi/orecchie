import "server-only";
import { eq, inArray } from "drizzle-orm";
import { after } from "next/server";
import { getDb } from "@/db";
import { books, seedBooks } from "@/db/schema";
import type { UserTx } from "@/db/with-user";
import { SEED_BY_KEY } from "@/domain/seeds";
import { resolveSeed } from "./catalog";

/*
 * Copertine vere per la pagina di presentazione. Si leggono dal database (tabelle condivise, senza RLS):
 * i libri del quiz vengono cercati nel catalogo una volta sola e restano salvati.
 * Quelle che mancano si cercano subito (al massimo 4 secondi di attesa) e restano salvate.
 */
export async function landingCovers(keys: readonly string[], lang: "it" | "en" | "de"): Promise<Map<string, string>> {
  const db = getDb();
  const seedKeys = keys.map((k) => `${k}:${lang}`);
  const rows = await db
    .select({ seedKey: seedBooks.seedKey, coverUrl: books.coverUrl })
    .from(seedBooks)
    .innerJoin(books, eq(books.id, seedBooks.bookId))
    .where(inArray(seedBooks.seedKey, seedKeys));
  const covers = new Map<string, string>();
  for (const r of rows) if (r.coverUrl) covers.set(r.seedKey.split(":")[0], r.coverUrl);

  const missing = keys.filter((k) => !covers.has(k));
  if (missing.length > 0) {
    // Si cercano in parallelo, ma la pagina aspetta al massimo qualche secondo:
    // quelle che arrivano tardi finiscono comunque nel database per la prossima visita.
    const work = Promise.all(
      missing.map(async (key) => {
        const seed = SEED_BY_KEY.get(key);
        if (!seed) return;
        try {
          const book = await db.transaction((tx) => resolveSeed(tx as unknown as UserTx, seed, lang));
          if (book.coverUrl) covers.set(key, book.coverUrl);
        } catch (e) {
          console.error(`Copertina ${key}:${lang} non trovata`, e);
        }
      }),
    );
    after(() => work);
    await Promise.race([work, new Promise((r) => setTimeout(r, 4000))]);
  }
  return covers;
}
