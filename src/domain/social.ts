/** Logica pura della parte social: affinità di gusti, esito delle scommesse sull'amico, riepilogo. */

export interface Rated {
  bookKey: string;
  genre: string;
  score: number;
}

/** Libri votati minimi (per ciascuno) perché abbia senso dare una percentuale. */
export const MIN_RATED = 3;

/**
 * Affinità 0–100. Unisce due segnali:
 *  - quanto i voti sui libri letti da entrambi sono vicini (conta di più quanti più ne avete in comune);
 *  - quanto vi piacciono gli stessi generi (è l'unico segnale se non avete libri in comune).
 */
export function affinity(mine: readonly Rated[], theirs: readonly Rated[]) {
  const other = new Map(theirs.map((b) => [b.bookKey, b.score]));
  const common = mine.filter((b) => other.has(b.bookKey)).map((b) => ({ bookKey: b.bookKey, mine: b.score, theirs: other.get(b.bookKey)! }));
  common.sort((a, b) => Math.abs(b.mine - b.theirs) - Math.abs(a.mine - a.theirs));
  if (mine.length < MIN_RATED || theirs.length < MIN_RATED) return { percent: null, common };

  const vector = (list: readonly Rated[]) => {
    const v = new Map<string, number>();
    for (const b of list) v.set(b.genre, (v.get(b.genre) ?? 0) + b.score);
    return v;
  };
  const a = vector(mine);
  const b = vector(theirs);
  const norm = (v: Map<string, number>) => Math.sqrt([...v.values()].reduce((s, x) => s + x * x, 0));
  const genres = [...a].reduce((s, [g, x]) => s + x * (b.get(g) ?? 0), 0) / (norm(a) * norm(b));

  let value = genres;
  if (common.length) {
    const diff = common.reduce((s, c) => s + Math.abs(c.mine - c.theirs), 0) / common.length;
    const scores = Math.max(0, 1 - diff / 5);
    const w = common.length / (common.length + 2);
    value = w * scores + (1 - w) * genres;
  }
  return { percent: Math.round(Math.min(1, Math.max(0, value)) * 100), common };
}

export type BetResult = "esatto" | "quasi" | "mancato";

export function betResult(guess: number, score: number): BetResult {
  const d = Math.abs(guess - score);
  return d === 0 ? "esatto" : d === 1 ? "quasi" : "mancato";
}

export interface RecapBook {
  title: string;
  genre: string;
  emotions: readonly string[];
  score: number | null;
  pages: number | null;
  finishedOn: string | null;
  coverUrl: string | null;
}

/** Riepilogo di un anno (o di tutta la libreria, con year = null). */
export function recap(books: readonly RecapBook[], year: number | null) {
  const list = year == null ? [...books] : books.filter((b) => b.finishedOn?.startsWith(`${year}-`));
  const top = (values: string[], n: number) => {
    const c = new Map<string, number>();
    for (const v of values) c.set(v, (c.get(v) ?? 0) + 1);
    return [...c].sort((a, b) => b[1] - a[1]).slice(0, n).map(([v]) => v);
  };
  const rated = list.filter((b) => b.score != null).sort((a, b) => b.score! - a.score!);
  return {
    count: list.length,
    pages: list.reduce((s, b) => s + (b.pages ?? 0), 0),
    average: rated.length ? Math.round((rated.reduce((s, b) => s + b.score!, 0) / rated.length) * 10) / 10 : null,
    best: rated.slice(0, 3),
    genres: top(list.map((b) => b.genre), 3),
    emotions: top(list.flatMap((b) => [...b.emotions]), 3),
    undated: books.filter((b) => !b.finishedOn).length,
  };
}
