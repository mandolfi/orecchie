import "server-only";
import { recap } from "@/domain/social";
import type { UserContext } from "./context";
import { listShelf } from "./repo";

/** Riepilogo dell'anno scelto (o di sempre), con l'elenco degli anni disponibili. */
export async function userRecap(ctx: UserContext, wanted: string | null) {
  const read = await listShelf(ctx.tx, ctx.userId, "letto");
  const thisYear = Number(ctx.today.slice(0, 4));
  const years = [...new Set([thisYear, ...read.filter((r) => r.finishedOn).map((r) => Number(r.finishedOn!.slice(0, 4)))])].sort((a, b) => b - a);
  const year = wanted === "sempre" ? null : years.includes(Number(wanted)) ? Number(wanted) : thisYear;
  const data = recap(
    read.map((r) => ({
      title: r.book.title,
      genre: r.book.genre,
      emotions: r.emotions,
      score: r.score,
      pages: r.book.pageCount,
      finishedOn: r.finishedOn,
      coverUrl: r.book.coverUrl,
    })),
    year,
  );
  return { year, years, ...data };
}
