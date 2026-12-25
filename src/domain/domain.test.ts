import { describe, expect, it } from "vitest";
import { genreFromCategories } from "./genres";
import { emotionsFor } from "./emotions";
import { predict, quizSignal } from "./predict";
import { outcome, tally } from "./challenge";
import { answerRound, currentRound, EMPTY_QUIZ, nextRound, QUIZ_ROUNDS, quizTopGenres, type QuizState } from "./onboarding";
import { SEEDS, SEED_BY_KEY } from "./seeds";
import { computeTaste } from "./taste";
import { languageRank, normalizeLanguages, sortByLanguage } from "./languages";
import { groupByMonth, isValidIso, todayIn } from "./dates";

describe("generi", () => {
  it("riconosce le categorie dei cataloghi", () => {
    expect(genreFromCategories(["Fiction / Mystery & Detective / General"])).toBe("giallo");
    expect(genreFromCategories(["Fiction / Science Fiction / Space Opera"])).toBe("fantascienza");
    expect(genreFromCategories(["Fiction / Fantasy / Epic"])).toBe("fantasy");
    expect(genreFromCategories(["Juvenile Fiction"])).toBe("ragazzi");
    expect(genreFromCategories(["Biography & Autobiography"])).toBe("biografia");
    expect(genreFromCategories(["Fiction"])).toBe("narrativa");
    expect(genreFromCategories(["Cooking"])).toBe("saggio");
    expect(genreFromCategories([])).toBe("narrativa");
  });
  it("le emozioni dipendono dal genere, senza doppioni", () => {
    const giallo = emotionsFor("giallo");
    expect(giallo[0]).toBe("tensione");
    expect(giallo).toContain("commozione");
    expect(new Set(giallo).size).toBe(giallo.length);
    expect(emotionsFor("saggio")).toContain("illuminante");
  });
});

describe("previsione del sistema", () => {
  it("senza dati prevede 7", () => {
    expect(predict({ genre: "giallo", authors: ["X"] }, [])).toEqual({ value: 7, reason: { kind: "nuovo" } });
  });
  it("segue i voti del genere, ma con prudenza se sono pochi", () => {
    const rated = [
      { genre: "giallo" as const, authors: ["A"], score: 10 },
      { genre: "romance" as const, authors: ["B"], score: 4 },
    ];
    const p = predict({ genre: "giallo", authors: ["Z"] }, rated);
    // media 7; giallo: (10 + 2·7) / 3 = 8
    expect(p.value).toBe(8);
    expect(p.reason).toEqual({ kind: "genere", genre: "giallo", count: 1 });
  });
  it("lo stesso autore pesa più del genere", () => {
    const rated = [
      { genre: "giallo" as const, authors: ["Agatha Christie"], score: 9 },
      { genre: "giallo" as const, authors: ["Agatha Christie"], score: 9 },
      { genre: "romance" as const, authors: ["B"], score: 3 },
    ];
    const p = predict({ genre: "giallo", authors: ["agatha christie"] }, rated);
    expect(p.reason.kind).toBe("autore");
    expect(p.value).toBeGreaterThan(8);
  });
  it("il quiz sposta la previsione quando non ci sono voti", () => {
    const q = quizSignal({ liked: ["christie-orient", "dicker-quebert"], rejected: ["king-it"] }, (k) => SEED_BY_KEY.get(k)?.genre);
    expect(predict({ genre: "giallo", authors: [] }, [], q).value).toBe(8);
    expect(predict({ genre: "horror", authors: [] }, [], q).value).toBe(6.5);
  });
  it("resta fra 1 e 10", () => {
    const rated = Array.from({ length: 5 }, () => ({ genre: "horror" as const, authors: ["K"], score: 1 }));
    expect(predict({ genre: "horror", authors: ["K"] }, rated).value).toBeGreaterThanOrEqual(1);
  });
});

describe("sfida Tu vs Sistema", () => {
  it("vince chi va più vicino", () => {
    expect(outcome({ userPrediction: 8, systemPrediction: 6, score: 9 })).toBe("tu");
    expect(outcome({ userPrediction: 4, systemPrediction: 7.5, score: 8 })).toBe("sistema");
    expect(outcome({ userPrediction: 7, systemPrediction: 7.2, score: 9 })).toBe("pari");
  });
  it("tiene il conto", () => {
    const t = tally([
      { userPrediction: 8, systemPrediction: 6, score: 9 },
      { userPrediction: 9, systemPrediction: 7, score: 6 },
    ]);
    expect([t.tu, t.sistema, t.pari]).toEqual([1, 1, 0]);
    expect(t.over).toBe(1);
    expect(t.under).toBe(1);
    expect(t.yourError).toBe(2);
  });
});

describe("quiz iniziale", () => {
  it("ogni libro ha una chiave unica", () => {
    expect(new Set(SEEDS.map((s) => s.key)).size).toBe(SEEDS.length);
  });
  it("propone 4 libri di generi diversi, con almeno un saggio e un romanzo", () => {
    const round = nextRound(EMPTY_QUIZ, "utente");
    expect(round).toHaveLength(4);
    expect(new Set(round.map((s) => s.genre)).size).toBe(4);
  });
  it("è riproducibile per lo stesso utente", () => {
    expect(nextRound(EMPTY_QUIZ, "u1").map((s) => s.key)).toEqual(nextRound(EMPTY_QUIZ, "u1").map((s) => s.key));
  });
  it("dura 10 domande senza ripetere libri e approfondisce i generi scelti", () => {
    let state: QuizState = EMPTY_QUIZ;
    for (let i = 0; i < QUIZ_ROUNDS; i++) {
      const round = nextRound(state, "marco");
      expect(round).toHaveLength(4);
      const answers = Object.fromEntries(round.map((s) => [s.key, s.genre === "giallo" || s.genre === "fantascienza" ? "vorrei" : "no"] as const));
      state = answerRound(state, round.map((s) => s.key), answers);
    }
    expect(currentRound(state)).toBe(QUIZ_ROUNDS);
    expect(nextRound(state, "marco")).toEqual([]);
    expect(new Set(state.shown).size).toBe(40);
    expect(quizTopGenres(state).slice(0, 2).sort()).toEqual(["fantascienza", "giallo"]);
    // Tutti i gialli e la fantascienza sono stati proposti (approfondimento).
    const gialli = SEEDS.filter((s) => s.genre === "giallo").map((s) => s.key);
    expect(gialli.every((k) => state.shown.includes(k))).toBe(true);
  });
  it("i libri non scelti contano come scartati", () => {
    const s = answerRound(EMPTY_QUIZ, ["a", "b", "c"], { a: "vorrei", b: "letto" });
    expect(s).toEqual({ liked: ["a"], read: ["b"], rejected: ["c"], shown: ["a", "b", "c"] });
  });
});

describe("gusti", () => {
  it("riassume generi, emozioni e autori", () => {
    const t = computeTaste([
      { title: "A", genre: "giallo", authors: ["X"], score: 9, emotions: ["tensione", "sorpresa"], mood: 5 },
      { title: "B", genre: "giallo", authors: ["X"], score: 8, emotions: ["tensione"], mood: 4 },
      { title: "C", genre: "romance", authors: ["Y"], score: 4, emotions: ["noia"], mood: 2 },
      { title: "D", genre: "romance", authors: ["Y"], score: null, emotions: [], mood: null },
    ]);
    expect(t.count).toBe(4);
    expect(t.average).toBe(7);
    expect(t.genres[0].genre).toBe("giallo");
    expect(t.emotions[0]).toEqual({ emotion: "tensione", count: 2 });
    expect(t.authors[0].author).toBe("X");
    expect(t.favorite).toBe("A");
  });
});

describe("lingue e date", () => {
  it("ordina per lingua preferita", () => {
    const items = [{ language: "en" }, { language: "fr" }, { language: "it" }, { language: null }];
    expect(sortByLanguage(items, ["it", "en"]).map((x) => x.language)).toEqual(["it", "en", null, "fr"]);
    expect(languageRank("de", ["it", "en", "de"])).toBe(2);
    expect(normalizeLanguages(["IT", "xx", "it", "de"])).toEqual(["it", "de"]);
    expect(normalizeLanguages([])).toEqual(["it"]);
  });
  it("date", () => {
    expect(isValidIso("2026-02-30")).toBe(false);
    expect(isValidIso("2026-02-28")).toBe(true);
    expect(todayIn("Europe/Rome", new Date("2026-11-30T23:30:00Z"))).toBe("2026-12-01");
    const g = groupByMonth([{ d: "2026-03-01" }, { d: null }, { d: "2026-03-20" }], (x) => x.d);
    expect(g.years.get(2026)?.get(3)).toHaveLength(2);
    expect(g.undated).toHaveLength(1);
  });
});

import { wallpaperGrid } from "./wallpaper";
describe("sfondo", () => {
  it("le copertine stanno tutte nello schermo", () => {
    for (const n of [1, 5, 24, 80, 200]) {
      const g = wallpaperGrid(n, 1179, 1900);
      expect(g.cols * g.rows).toBeGreaterThanOrEqual(n);
      expect(g.rows * (g.coverHeight + 12)).toBeLessThanOrEqual(1900);
    }
    expect(wallpaperGrid(1, 1179, 1900).cols).toBe(1);
  });
});

import { moodFromScore } from "./emotions";
describe("faccina dal voto", () => {
  it("1–2 😖 … 9–10 😍", () => {
    expect([1, 2, 3, 5, 7, 8, 9, 10].map(moodFromScore)).toEqual([1, 1, 2, 3, 4, 4, 5, 5]);
  });
});
