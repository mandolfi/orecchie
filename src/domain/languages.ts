/** Lingue di lettura proposte (ISO 639-1), con il nome nella lingua stessa. */
export const READING_LANGUAGES: Record<string, string> = {
  it: "Italiano",
  en: "English",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  pt: "Português",
  nl: "Nederlands",
  sv: "Svenska",
  da: "Dansk",
  no: "Norsk",
  pl: "Polski",
  ro: "Română",
  el: "Ελληνικά",
  ru: "Русский",
  uk: "Українська",
  tr: "Türkçe",
  ar: "العربية",
  he: "עברית",
  ja: "日本語",
  zh: "中文",
  ko: "한국어",
  hi: "हिन्दी",
};

export function isReadingLanguage(v: unknown): v is string {
  return typeof v === "string" && v in READING_LANGUAGES;
}

/** Pulisce l'elenco delle lingue: solo codici noti, senza doppioni, almeno una. */
export function normalizeLanguages(langs: readonly string[], fallback = "it"): string[] {
  const out = [...new Set(langs.map((l) => l.toLowerCase().slice(0, 2)).filter(isReadingLanguage))];
  return out.length ? out : [fallback];
}

/**
 * Posizione di una lingua nelle preferenze: 0 = prima lingua. Le lingue non scelte
 * vengono dopo tutte quelle scelte; un libro senza lingua nota sta in mezzo.
 */
export function languageRank(lang: string | null | undefined, preferred: readonly string[]): number {
  if (!lang) return preferred.length;
  const i = preferred.indexOf(lang.toLowerCase().slice(0, 2));
  return i === -1 ? preferred.length + 1 : i;
}

/** Ordina i risultati per lingua preferita, mantenendo l'ordine di pertinenza a parità di lingua. */
export function sortByLanguage<T extends { language: string | null }>(items: readonly T[], preferred: readonly string[]): T[] {
  return items
    .map((item, i) => ({ item, i, r: languageRank(item.language, preferred) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.item);
}
