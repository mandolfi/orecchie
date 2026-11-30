"use client";

import { READING_LANGUAGES } from "@/domain/languages";
import { useT } from "@/i18n/client";
import { ArrowDown, ArrowUp, XIcon } from "./icons";

/** Elenco ordinato delle lingue di lettura: la prima è la preferita. */
export function LanguageEditor({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { t } = useT();
  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  const others = Object.keys(READING_LANGUAGES).filter((l) => !value.includes(l));
  return (
    <div>
      <ol className="grid gap-2">
        {value.map((l, i) => (
          <li key={l} className="flex items-center gap-3 rounded-2xl border border-line bg-card px-3 py-2">
            <span className={`flex h-8 w-8 items-center justify-center rounded-full font-display font-semibold ${i === 0 ? "bg-ribbon text-white" : "bg-sunken"}`}>
              {i + 1}
            </span>
            <span className="flex-1 font-medium">{READING_LANGUAGES[l] ?? l}</span>
            <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t("onboarding.moveUp")} className="rounded-full p-2 text-muted hover:bg-sunken disabled:opacity-30">
              <ArrowUp />
            </button>
            <button
              type="button"
              disabled={i === value.length - 1}
              onClick={() => move(i, 1)}
              aria-label={t("onboarding.moveDown")}
              className="rounded-full p-2 text-muted hover:bg-sunken disabled:opacity-30"
            >
              <ArrowDown />
            </button>
            <button
              type="button"
              disabled={value.length === 1}
              onClick={() => onChange(value.filter((x) => x !== l))}
              aria-label={t("onboarding.remove")}
              className="rounded-full p-2 text-muted hover:bg-sunken disabled:opacity-30"
            >
              <XIcon />
            </button>
          </li>
        ))}
      </ol>
      <select
        value=""
        onChange={(e) => e.target.value && onChange([...value, e.target.value])}
        className="mt-3 min-h-11 rounded-full border border-line bg-card px-4 text-sm"
        aria-label={t("onboarding.langsAdd")}
      >
        <option value="">+ {t("onboarding.langsAdd")}</option>
        {others.map((l) => (
          <option key={l} value={l}>
            {READING_LANGUAGES[l]}
          </option>
        ))}
      </select>
    </div>
  );
}
