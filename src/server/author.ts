import "server-only";
import { dedupeKey } from "@/domain/catalog-map";
import { isGenre } from "@/domain/genres";
import { predict } from "@/domain/predict";
import type { UserContext } from "./context";
import { searchCatalog } from "./catalog";
import * as repo from "./repo";

const lastName = (a: string) => dedupeKey({ title: "", authors: [a] }).split("|")[1];

/** Pagina di un autore: i suoi libri in libreria e gli altri dal catalogo, ordinati per previsione. */
export async function authorPage(ctx: UserContext, author: string) {
  const mine = await repo.shelfByAuthor(ctx.tx, ctx.userId, author);
  const q = process.env.GOOGLE_BOOKS_API_KEY ? `inauthor:"${author}"` : author;
  let catalogDown = false;
  const found = await searchCatalog(ctx.tx, q, ctx.profile.readingLanguages, 30).catch(() => {
    catalogDown = true;
    return [];
  });
  const want = lastName(author);
  const owned = new Set(mine.map((m) => dedupeKey(m.book)));
  const seen = new Set<string>();
  const [rated] = [await repo.ratedBooks(ctx.tx, ctx.userId)];
  const quiz = repo.profileQuiz(ctx.profile);
  const others = found
    .filter((b) => b.authors.some((a) => lastName(a) === want))
    .filter((b) => {
      const k = dedupeKey(b);
      if (owned.has(k) || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .map((book) => ({
      book,
      prediction: predict({ genre: isGenre(book.genre) ? book.genre : "narrativa", authors: book.authors }, rated, quiz),
    }))
    // A parità di previsione, prima le copertine (spesso le edizioni più note).
    .sort((a, b) => b.prediction.value - a.prediction.value || Number(Boolean(b.book.coverUrl)) - Number(Boolean(a.book.coverUrl)));
  return { mine, others, catalogDown };
}
