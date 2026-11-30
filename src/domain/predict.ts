import type { Genre } from "./genres";
import type { PredictionReason } from "@/db/schema";

/**
 * La previsione "del sistema": quanto (1–10) piacerà un libro all'utente.
 * È volutamente semplice e spiegabile, così la sfida Tu vs Sistema è leale:
 *
 *  1. si parte dalla media dei voti dell'utente (7 se non ha ancora votato nulla);
 *  2. si corregge con i voti dati allo stesso genere, "tirati" verso la media
 *     quando sono pochi (un solo libro non fa un gusto);
 *  3. si aggiunge il segnale del quiz iniziale sul genere (scelti / scartati);
 *  4. se l'utente ha già votato lo stesso autore, quel dato pesa più di tutto.
 */

export interface RatedBook {
  genre: Genre;
  authors: readonly string[];
  score: number;
}

export interface QuizSignal {
  /** Libri del quiz scelti ("lo leggerei") e scartati, per genere. */
  liked: Partial<Record<Genre, number>>;
  rejected: Partial<Record<Genre, number>>;
}

export interface Prediction {
  value: number;
  reason: PredictionReason;
}

export const DEFAULT_MEAN = 7;
/** Quanti libri "immaginari" con voto medio si aggiungono a ogni genere (shrinkage). */
const GENRE_PRIOR = 2;
const AUTHOR_PRIOR = 1;

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

export function clampScore(x: number): number {
  return Math.min(10, Math.max(1, x));
}

const normAuthor = (a: string) => a.trim().toLowerCase();

export function predict(book: { genre: Genre; authors: readonly string[] }, rated: readonly RatedBook[], quiz?: QuizSignal | null): Prediction {
  const base = rated.length ? mean(rated.map((r) => r.score)) : DEFAULT_MEAN;

  // Genere.
  const sameGenre = rated.filter((r) => r.genre === book.genre).map((r) => r.score);
  const genreEstimate = (sameGenre.reduce((a, b) => a + b, 0) + GENRE_PRIOR * base) / (sameGenre.length + GENRE_PRIOR);

  // Quiz: ogni "lo leggerei" vale +0,5, ogni scarto −0,5 (al massimo ±1), e pesa meno man mano che si vota.
  const liked = quiz?.liked[book.genre] ?? 0;
  const rejected = quiz?.rejected[book.genre] ?? 0;
  const quizShift = Math.max(-1, Math.min(1, 0.5 * liked - 0.5 * rejected)) * (GENRE_PRIOR / (sameGenre.length + GENRE_PRIOR));

  let value = genreEstimate + quizShift;
  let reason: PredictionReason;
  if (sameGenre.length > 0) reason = { kind: "genere", genre: book.genre, count: sameGenre.length };
  else if (liked + rejected > 0) reason = { kind: "quiz", genre: book.genre, count: liked - rejected };
  else if (rated.length > 0) reason = { kind: "media", count: rated.length };
  else reason = { kind: "nuovo" };

  // Autore: se ne ha già letti, conta più del genere.
  const authors = new Set(book.authors.map(normAuthor));
  const sameAuthor = rated.filter((r) => r.authors.some((a) => authors.has(normAuthor(a))));
  if (sameAuthor.length > 0) {
    const scores = sameAuthor.map((r) => r.score);
    value = (scores.reduce((a, b) => a + b, 0) + AUTHOR_PRIOR * value) / (scores.length + AUTHOR_PRIOR);
    const author = book.authors.find((a) => sameAuthor.some((r) => r.authors.some((x) => normAuthor(x) === normAuthor(a))));
    reason = { kind: "autore", author, count: sameAuthor.length };
  }

  return { value: round1(clampScore(value)), reason };
}

/** Segnale del quiz per genere, a partire dalle chiavi scelte/scartate e dal genere di ogni chiave. */
export function quizSignal(
  answers: { liked: readonly string[]; rejected: readonly string[] } | null | undefined,
  genreOf: (key: string) => Genre | undefined,
): QuizSignal {
  const signal: QuizSignal = { liked: {}, rejected: {} };
  if (!answers) return signal;
  for (const k of answers.liked) {
    const g = genreOf(k);
    if (g) signal.liked[g] = (signal.liked[g] ?? 0) + 1;
  }
  for (const k of answers.rejected) {
    const g = genreOf(k);
    if (g) signal.rejected[g] = (signal.rejected[g] ?? 0) + 1;
  }
  return signal;
}
