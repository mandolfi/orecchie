/** Lingue dell'interfaccia. L'italiano è la lingua di partenza. */
export const LOCALES = ["it", "en", "de"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "it";
export const LOCALE_COOKIE = "orecchie_lingua";

export const LOCALE_NAMES: Record<Locale, string> = { it: "Italiano", en: "English", de: "Deutsch" };

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

/** Dalla testata Accept-Language del browser: la prima lingua supportata, altrimenti l'italiano. */
export function fromAcceptLanguage(header: string | null | undefined): Locale {
  if (!header) return DEFAULT_LOCALE;
  const tags = header
    .split(",")
    .map((p) => {
      const [tag, q] = p.trim().split(";q=");
      return { lang: tag.slice(0, 2).toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  return tags.find((t) => isLocale(t.lang))?.lang as Locale | undefined ?? DEFAULT_LOCALE;
}
