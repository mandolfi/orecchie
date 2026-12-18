"use client";

import { useTransition } from "react";
import { LOCALES, LOCALE_NAMES } from "@/i18n/locale";
import { useT } from "@/i18n/client";
import { setLocale } from "@/server/locale-action";

/** Selettore della lingua per le pagine pubbliche: IT · EN · DE. */
export function LanguageSwitch({ className = "" }: { className?: string }) {
  const { t, locale } = useT();
  const [pending, start] = useTransition();
  return (
    <div role="group" aria-label={t("langs.label")} className={`inline-flex rounded-full border border-line bg-card p-0.5 text-xs ${className}`}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          title={LOCALE_NAMES[l]}
          aria-pressed={l === locale}
          disabled={pending}
          onClick={() => start(() => setLocale(l))}
          className={`rounded-full px-2.5 py-1 font-semibold uppercase tracking-wide ${l === locale ? "bg-ink text-paper" : "text-muted hover:text-ink"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
