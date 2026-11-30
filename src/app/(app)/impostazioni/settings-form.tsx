"use client";

import { useState, useTransition } from "react";
import { LanguageEditor } from "@/components/language-editor";
import { btn } from "@/components/ui";
import { LOCALE_NAMES, LOCALES } from "@/i18n/locale";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";

interface Initial {
  displayName: string;
  handle: string;
  visibility: "amici" | "privato";
  locale: string;
  languages: string[];
}

export function SettingsForm({ initial }: { initial: Initial }) {
  const { t } = useT();
  const [v, setV] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const field = "mt-1 w-full rounded-xl border border-line bg-card px-3 py-2.5 outline-none focus:border-ink";

  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const a = await actions.saveSettings({ displayName: v.displayName, handle: v.handle, visibility: v.visibility, locale: v.locale });
          if (!a.ok) return setMsg({ ok: false, text: a.error });
          const b = await actions.saveReadingLanguages(v.languages);
          setMsg(b.ok ? { ok: true, text: t("settings.saved") } : { ok: false, text: b.error });
        });
      }}
    >
      <fieldset className="grid gap-4 rounded-3xl border border-line bg-card/60 p-5">
        <legend className="px-1 font-display text-lg font-semibold">{t("settings.profile")}</legend>
        <label>
          <span className="text-sm text-muted">{t("settings.displayName")}</span>
          <input value={v.displayName} onChange={(e) => setV({ ...v, displayName: e.target.value })} className={field} />
        </label>
        <label>
          <span className="text-sm text-muted">{t("settings.handle")}</span>
          <div className="flex items-center">
            <span className="mr-1 text-muted">@</span>
            <input value={v.handle} onChange={(e) => setV({ ...v, handle: e.target.value.toLowerCase() })} className={field} />
          </div>
          <span className="text-xs text-muted">{t("settings.handleHint")}</span>
        </label>
        <div>
          <span className="text-sm text-muted">{t("settings.visibility")}</span>
          <div className="mt-1 flex gap-2">
            {(["amici", "privato"] as const).map((vis) => (
              <button
                key={vis}
                type="button"
                aria-pressed={v.visibility === vis}
                onClick={() => setV({ ...v, visibility: vis })}
                className={`rounded-full border px-4 py-2 text-sm ${v.visibility === vis ? "border-ink bg-ink text-paper" : "border-line bg-card"}`}
              >
                {t(vis === "amici" ? "settings.visFriends" : "settings.visPrivate")}
              </button>
            ))}
          </div>
        </div>
        <label>
          <span className="text-sm text-muted">{t("settings.uiLanguage")}</span>
          <select value={v.locale} onChange={(e) => setV({ ...v, locale: e.target.value })} className={field}>
            {LOCALES.map((l) => (
              <option key={l} value={l}>
                {LOCALE_NAMES[l]}
              </option>
            ))}
          </select>
        </label>
      </fieldset>

      <fieldset className="rounded-3xl border border-line bg-card/60 p-5">
        <legend className="px-1 font-display text-lg font-semibold">{t("settings.readingLanguages")}</legend>
        <p className="mb-3 text-sm text-muted">{t("onboarding.langsHint")}</p>
        <LanguageEditor value={v.languages} onChange={(languages) => setV({ ...v, languages })} />
      </fieldset>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={btn.primary}>
          {pending ? t("common.saving") : t("common.save")}
        </button>
        {msg ? <p className={`text-sm ${msg.ok ? "text-moss" : "text-ribbon"}`}>{msg.text}</p> : null}
      </div>
    </form>
  );
}
