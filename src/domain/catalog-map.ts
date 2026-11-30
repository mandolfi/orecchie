import { genreFromCategories, type Genre } from "./genres";

/** Un libro come arriva dai cataloghi, prima di finire nella tabella `books`. */
export interface CatalogBook {
  source: "google" | "openlibrary";
  sourceId: string;
  title: string;
  subtitle: string | null;
  authors: string[];
  language: string | null;
  categories: string[];
  genre: Genre;
  description: string | null;
  coverUrl: string | null;
  publishedYear: number | null;
  pageCount: number | null;
  isbn13: string | null;
}

/* ------------------------------ Google Books ------------------------------ */

interface GoogleVolume {
  id?: string;
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publishedDate?: string;
    description?: string;
    industryIdentifiers?: { type?: string; identifier?: string }[];
    pageCount?: number;
    categories?: string[];
    imageLinks?: { smallThumbnail?: string; thumbnail?: string; small?: string; medium?: string };
    language?: string;
  };
}

/** Copertina di Google Books in https, senza l'effetto "pagina piegata". */
export function cleanGoogleCover(url: string | undefined): string | null {
  if (!url) return null;
  return url.replace(/^http:/, "https:").replace(/&edge=curl/g, "");
}

export function fromGoogle(v: GoogleVolume): CatalogBook | null {
  const info = v.volumeInfo;
  if (!v.id || !info?.title) return null;
  const categories = info.categories ?? [];
  const year = info.publishedDate ? Number(info.publishedDate.slice(0, 4)) : NaN;
  return {
    source: "google",
    sourceId: v.id,
    title: info.title.trim(),
    subtitle: info.subtitle?.trim() || null,
    authors: info.authors ?? [],
    language: info.language ? info.language.slice(0, 2).toLowerCase() : null,
    categories,
    genre: genreFromCategories(categories),
    description: info.description ? stripHtml(info.description).slice(0, 4000) : null,
    coverUrl: cleanGoogleCover(info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail),
    publishedYear: Number.isFinite(year) ? year : null,
    pageCount: info.pageCount || null,
    isbn13: info.industryIdentifiers?.find((i) => i.type === "ISBN_13")?.identifier ?? null,
  };
}

/* ------------------------------ Open Library ------------------------------ */

interface OpenLibraryDoc {
  key?: string;
  title?: string;
  subtitle?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  language?: string[];
  subject?: string[];
  isbn?: string[];
  number_of_pages_median?: number;
}

/** Codici a tre lettere di Open Library → ISO 639-1. */
const OL_LANG: Record<string, string> = {
  ita: "it", eng: "en", ger: "de", fre: "fr", spa: "es", por: "pt", dut: "nl", swe: "sv", dan: "da", nor: "no",
  pol: "pl", rum: "ro", gre: "el", rus: "ru", ukr: "uk", tur: "tr", ara: "ar", heb: "he", jpn: "ja", chi: "zh",
  kor: "ko", hin: "hi",
};
export const ISO_TO_OL: Record<string, string> = Object.fromEntries(Object.entries(OL_LANG).map(([k, v]) => [v, k]));

export function fromOpenLibrary(d: OpenLibraryDoc, preferred: readonly string[] = []): CatalogBook | null {
  if (!d.key || !d.title) return null;
  const langs = (d.language ?? []).map((l) => OL_LANG[l]).filter(Boolean);
  const language = preferred.find((p) => langs.includes(p)) ?? langs[0] ?? null;
  const categories = (d.subject ?? []).slice(0, 12);
  return {
    source: "openlibrary",
    sourceId: d.key.replace(/^\/works\//, ""),
    title: d.title.trim(),
    subtitle: d.subtitle?.trim() || null,
    authors: d.author_name ?? [],
    language,
    categories,
    genre: genreFromCategories(categories),
    description: null,
    coverUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : null,
    publishedYear: d.first_publish_year ?? null,
    pageCount: d.number_of_pages_median ?? null,
    isbn13: d.isbn?.find((i) => i.length === 13) ?? null,
  };
}

function stripHtml(s: string): string {
  return s.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#39;/g, "'");
}

/** Chiave per riconoscere lo stesso libro da cataloghi/edizioni diverse. */
export function dedupeKey(b: Pick<CatalogBook, "title" | "authors">): string {
  const t = b.title.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const a = (b.authors[0] ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]+/g, " ").trim().split(" ").pop() ?? "";
  return `${t}|${a}`;
}
