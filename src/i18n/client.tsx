"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { DEFAULT_LOCALE, type Locale } from "./locale";
import { makeT, type T } from "./t";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

/** Nei componenti client: const { t, locale } = useT(). */
export function useT(): { t: T; locale: Locale } {
  const locale = useContext(LocaleContext);
  const t = useMemo(() => makeT(locale), [locale]);
  return { t, locale };
}
