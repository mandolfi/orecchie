"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { profiles } from "@/db/schema";
import { isValidIso } from "@/domain/dates";
import { isEmotion } from "@/domain/emotions";
import { GENRES } from "@/domain/genres";
import { HANDLE_RE } from "@/domain/handle";
import { isReadingLanguage, normalizeLanguages } from "@/domain/languages";
import { answerRound, EMPTY_QUIZ, nextRound, type QuizAnswer, type QuizState } from "@/domain/onboarding";
import { SEED_BY_KEY, seedTitle } from "@/domain/seeds";
import { isLocale, LOCALE_COOKIE } from "@/i18n/locale";
import { makeT, type MessageKey } from "@/i18n/t";
import { asUser } from "./context";
import { CatalogUnavailable, resolveSeed, saveManualBook, searchCatalog } from "./catalog";
import { discoverBooks, tasteSummary } from "./recommend";
import * as repo from "./repo";
import * as social from "./social";

/*
 * Server action chiamate dall'interfaccia. Validano l'input, girano come
 * l'utente collegato (asUser → withUser, RLS attiva) e restituiscono un esito semplice.
 */

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(fn: () => Promise<T>, opts: { refresh?: boolean } = {}): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    if (opts.refresh !== false) refresh();
    return { ok: true, data };
  } catch (e) {
    const key: MessageKey | null =
      e instanceof repo.UserError ? e.key : e instanceof z.ZodError ? "errors.invalid" : e instanceof CatalogUnavailable ? "search.unavailable" : null;
    if (!key) throw e;
    const locale = await asUser(async ({ locale }) => locale).catch(() => "it" as const);
    return { ok: false, error: makeT(locale)(key) };
  }
}

const id = z.string().uuid();
const isoOrNull = z
  .string()
  .refine(isValidIso)
  .nullable()
  .optional()
  .transform((v) => v ?? null);
const status = z.enum(["da_leggere", "in_lettura", "letto"]);

/* ------------------------------- Catalogo ------------------------------- */

export interface SearchHit {
  id: string;
  title: string;
  subtitle: string | null;
  authors: string[];
  coverUrl: string | null;
  genre: string;
  language: string | null;
  publishedYear: number | null;
  shelfId: string | null;
  shelfStatus: repo.ShelfStatus | null;
}

export async function searchBooks(query: string): Promise<ActionResult<SearchHit[]>> {
  return run(
    () =>
      asUser(async ({ tx, userId, profile }) => {
        const q = z.string().max(200).parse(query);
        const found = await searchCatalog(tx, q, profile.readingLanguages);
        const onShelf = await repo.shelfStatusByBook(tx, userId, found.map((b) => b.id));
        return found.map((b) => ({
          id: b.id,
          title: b.title,
          subtitle: b.subtitle,
          authors: b.authors,
          coverUrl: b.coverUrl,
          genre: b.genre,
          language: b.language,
          publishedYear: b.publishedYear,
          shelfId: onShelf.get(b.id)?.id ?? null,
          shelfStatus: onShelf.get(b.id)?.status ?? null,
        }));
      }),
    { refresh: false },
  );
}

/** stay: l'utente resta sulla pagina (es. i consigli), quindi non serve ridisegnarla. */
export async function addBook(input: { bookId: string; status: repo.ShelfStatus; stay?: boolean }): Promise<ActionResult<{ shelfId: string }>> {
  return run(
    () =>
      asUser(async ({ tx, userId, today }) => {
        const v = z.object({ bookId: id, status }).parse(input);
        const row = await repo.addToShelf(tx, userId, v.bookId, { status: v.status, startedOn: today, finishedOn: null });
        return { shelfId: row.id };
      }),
    { refresh: !input.stay },
  );
}

const manualSchema = z.object({
  title: z.string().trim().min(1).max(300),
  author: z.string().trim().max(200),
  genre: z.enum(GENRES),
  language: z.string().refine(isReadingLanguage).nullable(),
  status,
});

export async function addManualBook(input: z.input<typeof manualSchema>): Promise<ActionResult<{ shelfId: string }>> {
  return run(() =>
    asUser(async ({ tx, userId, today }) => {
      const v = manualSchema.parse(input);
      const book = await saveManualBook(tx, v);
      const row = await repo.addToShelf(tx, userId, book.id, { status: v.status, startedOn: today, finishedOn: null });
      return { shelfId: row.id };
    }),
  );
}

/**
 * Voto veloce: il libro va tra i Letti con il solo voto (faccina dedotta, senza data).
 * Se è già in libreria (da leggere o in lettura) si recensisce quello.
 */
export async function quickRead(input: { bookId: string; score: number }): Promise<ActionResult<{ shelfId: string }>> {
  return run(
    () =>
      asUser(async ({ tx, userId, now }) => {
        const v = z.object({ bookId: id, score: z.number().int().min(1).max(10) }).parse(input);
        const shelfId = await repo.quickRead(tx, userId, v.bookId, v.score, now);
        return { shelfId };
      }),
    { refresh: false },
  );
}

export interface TitleMatch {
  line: string;
  hits: SearchHit[];
}

/** Elenco incollato: per ogni riga i migliori risultati del catalogo (il primo è la proposta). */
export async function matchTitles(lines: string[]): Promise<ActionResult<TitleMatch[]>> {
  return run(
    () =>
      asUser(async ({ tx, userId, profile }) => {
        // Si tolgono i segni di elenco ("- ", "1. "), non i numeri dei titoli ("1984").
        const clean = z
          .array(z.string().max(200))
          .parse(lines)
          .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").replace(/\s+[–—-]\s+/, " ").trim())
          .filter((l) => l.length >= 2)
          .slice(0, 40);
        const out: TitleMatch[] = [];
        // A gruppi di 4: veloce, senza martellare il catalogo.
        for (let i = 0; i < clean.length; i += 4) {
          const group = clean.slice(i, i + 4);
          const found = await Promise.all(group.map((l) => searchCatalog(tx, l, profile.readingLanguages, 3).catch(() => [])));
          group.forEach((line, j) => out.push({ line, hits: found[j].map((b) => toHit(b)) }));
        }
        const onShelf = await repo.shelfStatusByBook(tx, userId, out.flatMap((m) => m.hits.map((h) => h.id)));
        for (const m of out)
          for (const h of m.hits) {
            h.shelfId = onShelf.get(h.id)?.id ?? null;
            h.shelfStatus = onShelf.get(h.id)?.status ?? null;
          }
        return out;
      }),
    { refresh: false },
  );
}

function toHit(b: { id: string; title: string; subtitle: string | null; authors: string[]; coverUrl: string | null; genre: string; language: string | null; publishedYear: number | null }): SearchHit {
  return {
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    authors: b.authors,
    coverUrl: b.coverUrl,
    genre: b.genre,
    language: b.language,
    publishedYear: b.publishedYear,
    shelfId: null,
    shelfStatus: null,
  };
}

/* ------------------------------- Scaffale ------------------------------- */

export async function startReading(shelfId: string): Promise<ActionResult> {
  return run(() => asUser(async ({ tx, userId, today }) => repo.startReading(tx, userId, id.parse(shelfId), today)).then(() => undefined));
}

export async function backToWishlist(shelfId: string): Promise<ActionResult> {
  return run(() => asUser(async ({ tx, userId }) => repo.backToWishlist(tx, userId, id.parse(shelfId))).then(() => undefined));
}

export async function removeBook(shelfId: string): Promise<ActionResult> {
  return run(() => asUser(async ({ tx, userId }) => repo.removeFromShelf(tx, userId, id.parse(shelfId))).then(() => undefined));
}

export async function placeBet(shelfId: string, value: number): Promise<ActionResult> {
  return run(() =>
    asUser(async ({ tx, userId, now }) =>
      repo.setUserPrediction(tx, userId, id.parse(shelfId), z.number().int().min(1).max(10).parse(value), now),
    ).then(() => undefined),
  );
}

const reviewSchema = z.object({
  mood: z.number().int().min(1).max(5),
  emotions: z.array(z.string().refine(isEmotion)).max(12),
  score: z.number().int().min(1).max(10),
  note: z
    .string()
    .trim()
    .max(140)
    .nullable()
    .transform((v) => v || null),
  finishedOn: isoOrNull,
});

export async function saveReview(shelfId: string, input: z.input<typeof reviewSchema>): Promise<ActionResult<{ outcome: "tu" | "sistema" | "pari" | null }>> {
  return run(() =>
    asUser(async ({ tx, userId, now }) => repo.saveReview(tx, userId, id.parse(shelfId), reviewSchema.parse(input), now)),
  );
}

/* ------------------------------- Consigli ------------------------------- */

export async function discover(): Promise<ActionResult<{ count: number }>> {
  return run(() => asUser(async (ctx) => discoverBooks(ctx)));
}

export async function dismissRec(bookId: string): Promise<ActionResult> {
  // La scheda sparisce subito nell'interfaccia: niente ridisegno della pagina.
  return run(() => asUser(async ({ tx, userId, now }) => repo.dismissRecommendation(tx, userId, id.parse(bookId), now)), { refresh: false });
}

export async function refreshTaste(): Promise<ActionResult> {
  return run(() => asUser(async (ctx) => tasteSummary(ctx, true)).then(() => undefined));
}

/* ------------------------------ Onboarding ------------------------------ */

export interface QuizCard {
  key: string;
  title: string;
  author: string;
  genre: string;
  coverUrl: string | null;
}

/** Le 4 carte della domanda corrente, con le copertine nella lingua dell'utente. */
export async function quizRound(): Promise<ActionResult<{ round: number; cards: QuizCard[] }>> {
  return run(
    () =>
      asUser(async ({ tx, userId, profile, locale }) => {
        const state: QuizState = profile.onboarding ?? EMPTY_QUIZ;
        const seeds = nextRound(state, userId);
        const lang = (["it", "en", "de"] as const).find((l) => profile.readingLanguages.includes(l)) ?? locale;
        const cards = await Promise.all(
          seeds.map(async (s) => {
            const book = await resolveSeed(tx, s, lang).catch(() => null);
            return { key: s.key, title: seedTitle(s, lang), author: s.author, genre: s.genre, coverUrl: book?.coverUrl ?? null };
          }),
        );
        return { round: Math.floor(state.shown.length / 4), cards };
      }),
    { refresh: false },
  );
}

const answersSchema = z.record(z.string(), z.enum(["vorrei", "letto", "no"]));

export async function answerQuiz(keys: string[], answers: Record<string, QuizAnswer>): Promise<ActionResult> {
  return run(
    () =>
      asUser(async ({ tx, userId, profile }) => {
        const valid = z.array(z.string()).max(4).parse(keys).filter((k) => SEED_BY_KEY.has(k));
        const next = answerRound(profile.onboarding ?? EMPTY_QUIZ, valid, answersSchema.parse(answers));
        await tx.update(profiles).set({ onboarding: next }).where(eq(profiles.userId, userId));
      }),
    { refresh: false },
  );
}

/** Fine del quiz: i libri scelti possono finire in Da leggere, quelli già letti tra i Letti (senza data). */
export async function finishOnboarding(input: { addLiked: boolean }): Promise<ActionResult> {
  return run(() =>
    asUser(async ({ tx, userId, profile, now, locale }) => {
      const state = profile.onboarding ?? EMPTY_QUIZ;
      const lang = (["it", "en", "de"] as const).find((l) => profile.readingLanguages.includes(l)) ?? locale;
      const add = async (key: string, st: repo.ShelfStatus) => {
        const seed = SEED_BY_KEY.get(key);
        if (!seed) return;
        const book = await resolveSeed(tx, seed, lang);
        await repo.addToShelf(tx, userId, book.id, { status: st, finishedOn: null }).catch((e) => {
          if (!(e instanceof repo.UserError)) throw e;
        });
      };
      for (const k of state.read) await add(k, "letto");
      if (input.addLiked) for (const k of state.liked) await add(k, "da_leggere");
      await tx.update(profiles).set({ onboarding: state, onboardingDoneAt: now }).where(eq(profiles.userId, userId));
    }),
  );
}

export async function skipOnboarding(): Promise<ActionResult> {
  return run(() =>
    asUser(async ({ tx, userId, profile, now }) => {
      await tx
        .update(profiles)
        .set({ onboarding: profile.onboarding ?? EMPTY_QUIZ, onboardingDoneAt: now })
        .where(eq(profiles.userId, userId));
    }),
  );
}

export async function restartQuiz(): Promise<ActionResult> {
  return run(() =>
    asUser(async ({ tx, userId }) => {
      await tx.update(profiles).set({ onboarding: EMPTY_QUIZ, onboardingDoneAt: null }).where(eq(profiles.userId, userId));
    }),
  );
}

/* ------------------------------ Impostazioni ------------------------------ */

export async function saveReadingLanguages(langs: string[]): Promise<ActionResult> {
  return run(() =>
    asUser(async ({ tx, userId, locale }) => {
      const clean = normalizeLanguages(z.array(z.string()).max(30).parse(langs), locale);
      await tx.update(profiles).set({ readingLanguages: clean }).where(eq(profiles.userId, userId));
    }),
  );
}

const settingsSchema = z.object({
  displayName: z.string().trim().min(1).max(60),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => v.replace(/^@/, "")),
  visibility: z.enum(["amici", "privato"]),
  locale: z.string().refine(isLocale),
});

export async function saveSettings(input: z.input<typeof settingsSchema>): Promise<ActionResult> {
  return run(async () => {
    const v = settingsSchema.parse(input);
    if (!HANDLE_RE.test(v.handle)) throw new repo.UserError("errors.handleInvalid");
    await asUser(async ({ tx, userId }) => repo.updateProfile(tx, userId, v));
    (await cookies()).set(LOCALE_COOKIE, v.locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  });
}

/* --------------------------------- Amici --------------------------------- */

export async function requestFriend(handle: string): Promise<ActionResult> {
  return run(() => asUser(async ({ tx, userId }) => repo.sendFriendRequest(tx, userId, z.string().max(40).parse(handle))));
}

export async function acceptFriend(friendshipId: string): Promise<ActionResult> {
  return run(() => asUser(async ({ tx, userId, now }) => repo.acceptFriend(tx, userId, id.parse(friendshipId), now)));
}

export async function removeFriend(friendshipId: string): Promise<ActionResult> {
  return run(() => asUser(async ({ tx }) => repo.removeFriend(tx, id.parse(friendshipId))));
}

/* -------------------------------- Social -------------------------------- */

export async function sendSuggestion(friendIds: string[], bookId: string, message: string): Promise<ActionResult> {
  return run(
    () =>
      asUser(async ({ tx, userId }) => {
        const v = z
          .object({ friendIds: z.array(z.string()).min(1).max(50), bookId: id, message: z.string().trim().max(140) })
          .parse({ friendIds, bookId, message });
        for (const friend of v.friendIds) await social.sendSuggestion(tx, userId, friend, v.bookId, v.message || null);
      }),
    { refresh: false },
  );
}

export async function dismissSuggestion(suggestionId: string): Promise<ActionResult> {
  return run(() => asUser(async ({ tx, userId, now }) => social.dismissSuggestion(tx, userId, id.parse(suggestionId), now)));
}

export async function placeFriendBet(targetId: string, bookId: string, guess: number): Promise<ActionResult> {
  return run(() =>
    asUser(async ({ tx, userId }) =>
      social.placeFriendBet(tx, userId, z.string().max(100).parse(targetId), id.parse(bookId), z.number().int().min(1).max(10).parse(guess)),
    ),
  );
}
