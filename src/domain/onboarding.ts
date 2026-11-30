import { FICTION_GENRES, type Genre } from "./genres";
import { SEEDS, type Seed } from "./seeds";

/**
 * Quiz iniziale: 10 domande, 4 libri ciascuna, "Quali leggeresti?".
 * Le domande si adattano alle risposte:
 *  - all'inizio si esplorano generi mai proposti (per capire il più possibile);
 *  - poi si approfondiscono i generi scelti;
 *  - i generi scartati due volte non tornano più.
 */

export const QUIZ_ROUNDS = 10;
export const PER_ROUND = 4;

export interface QuizState {
  liked: string[];
  rejected: string[];
  read: string[];
  shown: string[];
}

export const EMPTY_QUIZ: QuizState = { liked: [], rejected: [], read: [], shown: [] };

/** Numero della domanda corrente (0-based): quante quaterne sono già state proposte e risposte. */
export function currentRound(state: QuizState): number {
  return Math.floor(state.shown.length / PER_ROUND);
}

/** Generatore pseudo-casuale riproducibile (mulberry32) da una stringa. */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function genreStats(state: QuizState, seeds: readonly Seed[]) {
  const byKey = new Map(seeds.map((x) => [x.key, x]));
  const stats = new Map<Genre, { shown: number; liked: number; rejected: number }>();
  const bump = (key: string, field: "shown" | "liked" | "rejected") => {
    const g = byKey.get(key)?.genre;
    if (!g) return;
    const cur = stats.get(g) ?? { shown: 0, liked: 0, rejected: 0 };
    cur[field]++;
    stats.set(g, cur);
  };
  state.shown.forEach((k) => bump(k, "shown"));
  state.liked.forEach((k) => bump(k, "liked"));
  state.read.forEach((k) => bump(k, "liked")); // l'ha letto: è comunque un genere che frequenta
  state.rejected.forEach((k) => bump(k, "rejected"));
  return stats;
}

/** Priorità di un genere per la prossima domanda (più alta = proposto prima). */
function priority(s: { shown: number; liked: number; rejected: number } | undefined): number {
  if (!s || s.shown === 0) return 3; // mai esplorato
  if (s.rejected >= 2 && s.liked === 0) return -1; // scartato: non torna
  if (s.liked > s.rejected) return 2 + Math.min(s.liked, 3) * 0.3; // piace: approfondire
  if (s.liked > 0) return 1;
  return 0.2;
}

/** I 4 libri della prossima domanda, oppure [] se il quiz è finito. */
export function nextRound(state: QuizState, rngSeed: string, seeds: readonly Seed[] = SEEDS): Seed[] {
  if (currentRound(state) >= QUIZ_ROUNDS) return [];
  const rand = seededRandom(`${rngSeed}:${state.shown.length}`);
  const shown = new Set(state.shown);
  const available = seeds.filter((x) => !shown.has(x.key));
  const stats = genreStats(state, seeds);

  // Generi che hanno ancora libri, ordinati per priorità (a parità, a caso).
  const genres = [...new Set(available.map((x) => x.genre))]
    .map((g) => ({ g, p: priority(stats.get(g)), r: rand() }))
    .filter((x) => x.p >= 0)
    .sort((a, b) => b.p - a.p || a.r - b.r);

  const picked: Seed[] = [];
  const usedGenres = new Set<Genre>();
  let fiction = 0;
  for (const { g } of genres) {
    if (picked.length === PER_ROUND) break;
    const isFiction = FICTION_GENRES.has(g);
    // Equilibrio: al massimo 3 di narrativa per domanda, così c'è sempre un saggio (e viceversa).
    if (isFiction && fiction >= PER_ROUND - 1) continue;
    if (!isFiction && picked.length - fiction >= PER_ROUND - 1) continue;
    const seed = available.find((x) => x.genre === g);
    if (!seed) continue;
    picked.push(seed);
    usedGenres.add(g);
    if (isFiction) fiction++;
  }
  // Pochi generi rimasti: si completa con qualsiasi libro non ancora proposto.
  for (const seed of available) {
    if (picked.length === PER_ROUND) break;
    if (!picked.includes(seed)) picked.push(seed);
  }
  return picked;
}

export type QuizAnswer = "vorrei" | "letto" | "no";

/** Registra le risposte a una domanda: i libri non scelti contano come "no". */
export function answerRound(state: QuizState, round: readonly string[], answers: Readonly<Record<string, QuizAnswer>>): QuizState {
  const next: QuizState = {
    liked: [...state.liked],
    rejected: [...state.rejected],
    read: [...state.read],
    shown: [...state.shown],
  };
  for (const key of round) {
    if (next.shown.includes(key)) continue;
    next.shown.push(key);
    const a = answers[key] ?? "no";
    if (a === "vorrei") next.liked.push(key);
    else if (a === "letto") next.read.push(key);
    else next.rejected.push(key);
  }
  return next;
}

/** Generi preferiti secondo il quiz, dal più amato. */
export function quizTopGenres(state: QuizState, seeds: readonly Seed[] = SEEDS): Genre[] {
  const stats = genreStats(state, seeds);
  return [...stats.entries()]
    .map(([g, s]) => ({ g, v: s.liked - s.rejected * 0.5 }))
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v)
    .map((x) => x.g);
}
