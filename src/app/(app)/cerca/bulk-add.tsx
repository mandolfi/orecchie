"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Cover } from "@/components/cover";
import { QuickScore } from "@/components/quick-score";
import { btn } from "@/components/ui";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";

/**
 * "Incolla un elenco": un titolo per riga. Per ogni riga si propone il libro più probabile
 * (con le alternative a portata di tocco) e lo si vota subito.
 */
export function BulkAdd() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [matches, setMatches] = useState<actions.TitleMatch[] | null>(null);
  const [choice, setChoice] = useState<Record<number, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  if (!open)
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-line bg-card/60 p-4">
        <p className="font-display text-lg font-semibold">{t("search.bulkTitle")}</p>
        <p className="mt-1 text-sm text-muted">{t("search.bulkHint")}</p>
        <button type="button" onClick={() => setOpen(true)} className={`${btn.small} mt-3`}>
          {t("search.bulkOpen")}
        </button>
      </div>
    );

  return (
    <section className="mt-8 rounded-2xl border border-line bg-card p-4">
      <p className="font-display text-lg font-semibold">{t("search.bulkTitle")}</p>
      <p className="mt-1 text-sm text-muted">{t("search.bulkHint")}</p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        placeholder={t("search.bulkPlaceholder")}
        className="mt-3 w-full rounded-xl border border-line bg-paper px-3 py-2.5 outline-none focus:border-ink"
      />
      <button
        type="button"
        disabled={pending || lines.length === 0}
        className={`${btn.primary} mt-2`}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await actions.matchTitles(lines);
            if (!r.ok) return setError(r.error);
            setMatches(r.data);
            setChoice({});
          })
        }
      >
        {pending ? t("search.bulkSearching", { n: Math.min(lines.length, 40) }) : t("search.bulkButton")}
      </button>
      {lines.length > 40 ? <p className="mt-1 text-xs text-muted">{t("search.bulkLimit")}</p> : null}
      {error ? <p className="mt-2 text-sm text-ribbon">{error}</p> : null}

      {matches ? (
        <ul className="mt-5 grid grid-cols-1 gap-2">
          {matches.map((m, i) => {
            const k = choice[i] ?? 0;
            const h = m.hits[k];
            if (!h)
              return (
                <li key={i} className="rounded-xl bg-sunken px-3 py-2 text-sm">
                  {t("search.bulkNotFound")}: <strong>{m.line}</strong> ·{" "}
                  <Link href={`/cerca?come=letto&q=${encodeURIComponent(m.line)}`} className="text-ribbon underline">
                    {t("search.button")}
                  </Link>
                </li>
              );
            return (
              <li key={i} className="flex gap-3 rounded-xl border border-line p-3">
                <Cover title={h.title} author={h.authors[0]} url={h.coverUrl} genre={h.genre} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted">“{m.line}”</p>
                  <p className="font-display font-semibold leading-tight">{h.title}</p>
                  <p className="truncate text-sm text-muted">{h.authors.join(", ") || t("common.unknownAuthor")}</p>
                  {h.shelfStatus === "letto" ? (
                    <p className="mt-1 text-xs font-semibold text-moss">✓ {t("search.onShelf")}</p>
                  ) : (
                    <QuickScore key={h.id} bookId={h.id} />
                  )}
                  {m.hits.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => setChoice((c) => ({ ...c, [i]: (k + 1) % m.hits.length }))}
                      className="mt-1 text-xs text-muted underline underline-offset-2 hover:text-ink"
                    >
                      {t("search.bulkOther")} ({k + 1}/{m.hits.length})
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
