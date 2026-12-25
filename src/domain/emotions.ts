import type { Genre } from "./genres";

/**
 * Emozioni della recensione da un minuto. Ogni genere ha le sue, più alcune valide per tutti.
 * Le chiavi sono stabili (finiscono nel database); i testi stanno nei dizionari i18n (emotions.*).
 */
export const EMOTIONS = [
  // comuni
  "commozione",
  "noia",
  "non_smettevo",
  "mi_ha_cambiato",
  "delusione",
  "nostalgia",
  "sorriso",
  // gialli e thriller
  "tensione",
  "sorpresa",
  "inquietudine",
  "non_lavevo_capito",
  "adrenalina",
  // fantasy e fantascienza
  "meraviglia",
  "epicita",
  "immersione",
  "confusione",
  "vertigine",
  // horror
  "paura",
  "disgusto",
  // romance
  "tenerezza",
  "struggimento",
  "farfalle",
  "rabbia_protagonisti",
  // narrativa, classici, storici
  "malinconia",
  "empatia",
  "bellezza_stile",
  "lentezza",
  "riflessione",
  // ragazzi, avventura, umorismo
  "divertimento",
  "leggerezza",
  "coraggio",
  // saggistica
  "illuminante",
  "utile",
  "pesante",
  "ho_cambiato_idea",
  "curiosita",
] as const;
export type Emotion = (typeof EMOTIONS)[number];

export function isEmotion(v: unknown): v is Emotion {
  return typeof v === "string" && (EMOTIONS as readonly string[]).includes(v);
}

const COMMON: Emotion[] = ["commozione", "non_smettevo", "noia", "delusione", "sorriso"];
const NONFICTION: Emotion[] = ["illuminante", "utile", "ho_cambiato_idea", "curiosita", "pesante", "mi_ha_cambiato"];

const BY_GENRE: Record<Genre, Emotion[]> = {
  giallo: ["tensione", "sorpresa", "non_lavevo_capito", "inquietudine", "adrenalina"],
  thriller: ["tensione", "adrenalina", "sorpresa", "inquietudine", "non_lavevo_capito"],
  fantasy: ["meraviglia", "epicita", "immersione", "coraggio", "confusione"],
  fantascienza: ["vertigine", "meraviglia", "riflessione", "immersione", "confusione"],
  horror: ["paura", "inquietudine", "tensione", "disgusto", "adrenalina"],
  romance: ["tenerezza", "farfalle", "struggimento", "rabbia_protagonisti", "sorriso"],
  storico: ["immersione", "empatia", "malinconia", "riflessione", "lentezza"],
  narrativa: ["empatia", "malinconia", "bellezza_stile", "riflessione", "lentezza"],
  classico: ["bellezza_stile", "riflessione", "malinconia", "lentezza", "mi_ha_cambiato"],
  avventura: ["adrenalina", "coraggio", "meraviglia", "divertimento", "immersione"],
  ragazzi: ["divertimento", "nostalgia", "meraviglia", "coraggio", "tenerezza"],
  umorismo: ["divertimento", "leggerezza", "sorriso", "riflessione", "noia"],
  poesia: ["bellezza_stile", "malinconia", "riflessione", "struggimento", "confusione"],
  fumetti: ["divertimento", "meraviglia", "immersione", "bellezza_stile", "adrenalina"],
  biografia: ["empatia", "illuminante", "coraggio", "riflessione", "curiosita"],
  storia: NONFICTION,
  scienza: ["vertigine", ...NONFICTION],
  filosofia: ["riflessione", ...NONFICTION],
  crescita: NONFICTION,
  economia: NONFICTION,
  saggio: NONFICTION,
};

/** Le emozioni da proporre per un genere: prima quelle tipiche, poi quelle comuni (senza doppioni). */
export function emotionsFor(genre: Genre): Emotion[] {
  return [...new Set([...BY_GENRE[genre], ...COMMON])];
}

/** Le faccine della reazione a caldo, da 1 (😖) a 5 (😍). */
export const MOODS = ["😖", "😕", "😐", "🙂", "😍"] as const;

/** Faccina dedotta dal voto, per le recensioni veloci (solo voto): 1–2 😖 … 9–10 😍. */
export function moodFromScore(score: number): number {
  return Math.min(5, Math.max(1, Math.ceil(score / 2)));
}
