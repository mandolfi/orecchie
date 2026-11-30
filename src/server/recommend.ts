import "server-only";
import { eq } from "drizzle-orm";
import { profiles } from "@/db/schema";
import { dedupeKey } from "@/domain/catalog-map";
import { isGenre, type Genre } from "@/domain/genres";
import { quizTopGenres } from "@/domain/onboarding";
import { predict, quizSignal } from "@/domain/predict";
import { SEED_BY_KEY } from "@/domain/seeds";
import { computeTaste, type Taste } from "@/domain/taste";
import { aiAvailable, suggestBooks, writeTasteSummary, type ReaderContext } from "./ai";
import type { UserContext } from "./context";
import { findBook, searchCatalog } from "./catalog";
import * as repo from "./repo";

/** Tutto ciò che il sistema sa dei gusti dell'utente. */
export async function readerContext(ctx: UserContext): Promise<ReaderContext & { taste: Taste }> {
  const [read, wish] = await Promise.all([repo.listShelf(ctx.tx, ctx.userId, "letto"), repo.listShelf(ctx.tx, ctx.userId, "da_leggere")]);
  const taste = computeTaste(
    read.map((r) => ({
      title: r.book.title,
      genre: isGenre(r.book.genre) ? r.book.genre : "narrativa",
      authors: r.book.authors,
      score: r.score,
      emotions: r.emotions,
      mood: r.mood,
    })),
  );
  const quiz = ctx.profile.onboarding;
  const signal = quizSignal(quiz, (k) => SEED_BY_KEY.get(k)?.genre);
  return {
    locale: ctx.locale,
    languages: ctx.profile.readingLanguages,
    taste,
    quizLiked: quiz ? quizTopGenres(quiz) : [],
    quizRejected: Object.entries(signal.rejected)
      .filter(([g, n]) => (n ?? 0) >= 2 && !signal.liked[g as Genre])
      .map(([g]) => g),
    read: read.map((r) => ({ title: r.book.title, author: r.book.authors[0] ?? "", score: r.score, emotions: r.emotions })),
    wishlist: wish.map((w) => ({ title: w.book.title, author: w.book.authors[0] ?? "" })),
  };
}

/** Ritratto dei gusti scritto dall'AI, rifatto al massimo una volta al giorno o dopo nuove letture. */
export async function tasteSummary(ctx: UserContext, force = false): Promise<string | null> {
  const p = ctx.profile;
  const fresh = p.tasteSummary && p.tasteSummaryAt && Date.now() - p.tasteSummaryAt.getTime() < 24 * 3600 * 1000;
  if (fresh && !force) return p.tasteSummary;
  if (!aiAvailable()) return p.tasteSummary;
  try {
    const summary = await writeTasteSummary(await readerContext(ctx));
    await ctx.tx.update(profiles).set({ tasteSummary: summary, tasteSummaryAt: ctx.now }).where(eq(profiles.userId, ctx.userId));
    return summary;
  } catch (e) {
    console.error("Ritratto dei gusti non riuscito", e);
    return p.tasteSummary;
  }
}

/** "Dalla mia lista": i libri da leggere ordinati per quanto il sistema pensa che piaceranno, oggi. */
export async function pickFromWishlist(ctx: UserContext) {
  const [wish, rated] = await Promise.all([repo.listShelf(ctx.tx, ctx.userId, "da_leggere"), repo.ratedBooks(ctx.tx, ctx.userId)]);
  const signal = quizSignal(ctx.profile.onboarding, (k) => SEED_BY_KEY.get(k)?.genre);
  const langs = ctx.profile.readingLanguages;
  return wish
    .map((item) => {
      const p = predict({ genre: isGenre(item.book.genre) ? item.book.genre : "narrativa", authors: item.book.authors }, rated, signal);
      // A parità di previsione, prima i libri nella lingua preferita.
      const langBonus = item.book.language && langs.indexOf(item.book.language) >= 0 ? (langs.length - langs.indexOf(item.book.language)) * 0.01 : 0;
      return { item, prediction: p, rank: p.value + langBonus };
    })
    .sort((a, b) => b.rank - a.rank);
}

/** "Scoprine di nuovi": l'AI propone, il catalogo verifica che i libri esistano davvero. */
export async function discoverBooks(ctx: UserContext): Promise<{ count: number; origin: "ai" | "catalogo" }> {
  const reader = await readerContext(ctx);
  const known = await repo.knownTitles(ctx.tx, ctx.userId);
  const knownKeys = new Set(known.map((k) => dedupeKey(k)));
  const recs: { bookId: string; reason: string; origin: "ai" | "catalogo" }[] = [];

  if (aiAvailable()) {
    try {
      const exclude = known.map((k) => `${k.title} — ${k.authors[0] ?? ""}`);
      const suggestions = await suggestBooks(reader, exclude);
      const found = await Promise.all(
        suggestions.map(async (s) => {
          const langs = [s.language, ...reader.languages.filter((l) => l !== s.language)];
          const book = await findBook(ctx.tx, s.title, s.author, langs);
          return book ? { book, reason: s.reason } : null;
        }),
      );
      for (const f of found) {
        if (!f || knownKeys.has(dedupeKey(f.book))) continue;
        knownKeys.add(dedupeKey(f.book));
        recs.push({ bookId: f.book.id, reason: f.reason, origin: "ai" });
      }
    } catch (e) {
      console.error("Consigli AI non riusciti, uso il catalogo", e);
    }
  }

  if (recs.length === 0) {
    // Ripiego: i titoli più rilevanti del catalogo per i generi preferiti.
    const genres = reader.taste.genres.map((g) => g.genre as string).concat(reader.quizLiked).slice(0, 3);
    const subjects = genres.length ? genres : ["narrativa"];
    for (const g of subjects) {
      const results = await searchCatalog(ctx.tx, `subject:${SUBJECT[g as Genre] ?? g}`, reader.languages, 10).catch(() => []);
      for (const b of results) {
        if (recs.length >= 8) break;
        if (knownKeys.has(dedupeKey(b))) continue;
        knownKeys.add(dedupeKey(b));
        recs.push({ bookId: b.id, reason: ctx.t("recs.fallbackReason", { genre: ctx.t(`genres.${g as Genre}`) }), origin: "catalogo" });
      }
    }
  }

  await repo.saveRecommendations(ctx.tx, ctx.userId, recs);
  return { count: recs.length, origin: recs[0]?.origin ?? "catalogo" };
}

/** Soggetti di ricerca (in inglese, li capiscono entrambi i cataloghi). */
const SUBJECT: Partial<Record<Genre, string>> = {
  giallo: "mystery",
  thriller: "thriller",
  fantasy: "fantasy",
  fantascienza: "science fiction",
  horror: "horror",
  romance: "romance",
  storico: "historical fiction",
  narrativa: "fiction",
  classico: "classics",
  avventura: "adventure",
  ragazzi: "young adult",
  umorismo: "humor",
  poesia: "poetry",
  fumetti: "graphic novels",
  biografia: "biography",
  storia: "history",
  scienza: "science",
  filosofia: "philosophy",
  crescita: "self-help",
  economia: "business",
  saggio: "essays",
};
