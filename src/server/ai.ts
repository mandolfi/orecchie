import "server-only";
import { generateText, Output } from "ai";
import { z } from "zod";
import { READING_LANGUAGES } from "@/domain/languages";
import type { Taste } from "@/domain/taste";

/*
 * Intelligenza artificiale via Vercel AI Gateway. Su Vercel l'autenticazione è automatica (OIDC);
 * in locale serve AI_GATEWAY_API_KEY. Senza, l'app funziona lo stesso con i ripieghi del catalogo.
 */

const MODEL = process.env.AI_MODEL ?? "anthropic/claude-sonnet-5.5";

export function aiAvailable(): boolean {
  return Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || process.env.VERCEL);
}

const LOCALE_NAME: Record<string, string> = { it: "Italian", en: "English", de: "German" };

export interface ReaderContext {
  locale: string;
  languages: readonly string[];
  taste: Taste;
  /** Generi preferiti e scartati nel quiz iniziale. */
  quizLiked: readonly string[];
  quizRejected: readonly string[];
  /** Libri letti, con voto ed emozioni (i più recenti e i più amati). */
  read: readonly { title: string; author: string; score: number | null; emotions: readonly string[] }[];
  wishlist: readonly { title: string; author: string }[];
}

function describeReader(r: ReaderContext): string {
  const langs = r.languages.map((l, i) => `${i + 1}. ${READING_LANGUAGES[l] ?? l} (${l})`).join(", ");
  const read = r.read
    .slice(0, 40)
    .map((b) => `- "${b.title}" — ${b.author}${b.score != null ? ` · score ${b.score}/10` : ""}${b.emotions.length ? ` · felt: ${b.emotions.join(", ")}` : ""}`)
    .join("\n");
  const wish = r.wishlist
    .slice(0, 30)
    .map((b) => `- "${b.title}" — ${b.author}`)
    .join("\n");
  const genres = r.taste.genres.map((g) => `${g.genre} (avg ${g.average}, ${g.count} books)`).join(", ");
  return [
    `Reading languages, in order of preference: ${langs}.`,
    r.taste.average != null ? `Average score given: ${r.taste.average}/10 over ${r.taste.count} books.` : "No books rated yet.",
    genres ? `Genres by enjoyment: ${genres}.` : "",
    r.quizLiked.length ? `In the onboarding quiz they wanted to read genres: ${r.quizLiked.join(", ")}.` : "",
    r.quizRejected.length ? `In the quiz they turned down genres: ${r.quizRejected.join(", ")}.` : "",
    read ? `Books read:\n${read}` : "",
    wish ? `Already on their wishlist (do not suggest these):\n${wish}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Ritratto dei gusti, 2–3 frasi nella lingua dell'interfaccia. */
export async function writeTasteSummary(r: ReaderContext): Promise<string> {
  const { output } = await generateText({
    model: MODEL,
    output: Output.object({ schema: z.object({ summary: z.string() }) }),
    timeout: 30000,
    maxRetries: 1,
    system:
      "You are a warm, perceptive bookseller. You describe a reader's taste in 2 or 3 short sentences, " +
      "second person, concrete (mention genres, moods, an author or two), never flattering clichés, no lists.",
    prompt: `Write the taste portrait in ${LOCALE_NAME[r.locale] ?? "Italian"}.\n\n${describeReader(r)}`,
  });
  return output.summary.trim();
}

const suggestionSchema = z.object({
  books: z
    .array(
      z.object({
        title: z.string().describe("Title of the edition in the chosen language, as published"),
        author: z.string(),
        language: z.string().describe("ISO 639-1 code of the language the reader should read it in"),
        reason: z.string().describe("One sentence, max 160 characters, why this reader will like it"),
      }),
    )
    .max(10),
});

export type Suggestion = z.infer<typeof suggestionSchema>["books"][number];

/** Libri nuovi da scoprire: titoli reali, nelle lingue dell'utente, con il perché. */
export async function suggestBooks(r: ReaderContext, exclude: readonly string[], count = 8): Promise<Suggestion[]> {
  const { output } = await generateText({
    model: MODEL,
    output: Output.object({ schema: suggestionSchema }),
    timeout: 45000,
    maxRetries: 1,
    system:
      "You are an expert bookseller who knows books in many languages. Suggest real, existing, findable books only " +
      "(never invent titles). Prefer the reader's first language: suggest books written in it or well translated into it; " +
      "use the second language when the original is in it or when no translation exists, and so on. " +
      "Mix safe bets with one or two surprising picks. Each reason must reference something concrete from the reader's history.",
    prompt:
      `Suggest ${count} books. Write the reasons in ${LOCALE_NAME[r.locale] ?? "Italian"}.\n\n${describeReader(r)}` +
      (exclude.length ? `\n\nDo NOT suggest any of these (already known):\n${exclude.slice(0, 120).map((t) => `- ${t}`).join("\n")}` : ""),
  });
  return output.books;
}
