import type { Emotion } from "./emotions";
import type { Genre } from "./genres";

/** Libro letto e votato, per il ritratto dei gusti. */
export interface ReadBook {
  title: string;
  genre: Genre;
  authors: readonly string[];
  score: number | null;
  emotions: readonly string[];
  mood: number | null;
}

export interface Taste {
  count: number;
  average: number | null;
  /** Generi in ordine di gradimento (media voti con shrinkage, almeno un libro). */
  genres: { genre: Genre; count: number; average: number }[];
  /** Emozioni più frequenti. */
  emotions: { emotion: Emotion; count: number }[];
  /** Autori con voto medio più alto (almeno un libro con voto). */
  authors: { author: string; count: number; average: number }[];
  /** Il libro con il voto più alto. */
  favorite: string | null;
}

export function computeTaste(books: readonly ReadBook[]): Taste {
  const rated = books.filter((b) => b.score != null) as (ReadBook & { score: number })[];
  const average = rated.length ? rated.reduce((a, b) => a + b.score, 0) / rated.length : null;
  const prior = average ?? 7;

  const byGenre = new Map<Genre, number[]>();
  for (const b of rated) byGenre.set(b.genre, [...(byGenre.get(b.genre) ?? []), b.score]);
  const genres = [...byGenre.entries()]
    .map(([genre, scores]) => ({
      genre,
      count: scores.length,
      average: round1(scores.reduce((a, b) => a + b, 0) / scores.length),
      rank: (scores.reduce((a, b) => a + b, 0) + 2 * prior) / (scores.length + 2) + scores.length * 0.05,
    }))
    .sort((a, b) => b.rank - a.rank)
    .map(({ genre, count, average }) => ({ genre, count, average }));

  const emo = new Map<string, number>();
  for (const b of books) for (const e of b.emotions) emo.set(e, (emo.get(e) ?? 0) + 1);
  const emotions = [...emo.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([emotion, count]) => ({ emotion: emotion as Emotion, count }));

  const byAuthor = new Map<string, number[]>();
  for (const b of rated) for (const a of b.authors) byAuthor.set(a, [...(byAuthor.get(a) ?? []), b.score]);
  const authors = [...byAuthor.entries()]
    .map(([author, scores]) => ({ author, count: scores.length, average: round1(scores.reduce((a, b) => a + b, 0) / scores.length) }))
    .sort((a, b) => b.average * Math.min(b.count, 3) - a.average * Math.min(a.count, 3))
    .slice(0, 5);

  const favorite = rated.length ? [...rated].sort((a, b) => b.score - a.score)[0].title : null;

  return { count: books.length, average: average == null ? null : round1(average), genres, emotions, authors, favorite };
}

function round1(x: number) {
  return Math.round(x * 10) / 10;
}
