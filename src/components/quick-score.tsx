"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";
import { scoreColor } from "./score";

/**
 * Voto con un tocco: il libro va tra i Letti con quel voto, senza aprire la recensione.
 * Si può cambiare voto toccandone un altro; i dettagli si aggiungono dopo, se si vuole.
 */
export function QuickScore({ bookId, onDone }: { bookId: string; onDone?: () => void }) {
  const { t } = useT();
  const [score, setScore] = useState<number | null>(null);
  const [shelfId, setShelfId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function pick(n: number) {
    setScore(n);
    setError(null);
    start(async () => {
      const r = await actions.quickRead({ bookId, score: n });
      if (!r.ok) {
        setScore(null);
        return setError(r.error);
      }
      setShelfId(r.data.shelfId);
      onDone?.();
    });
  }

  return (
    <div className="mt-2">
      <div role="radiogroup" aria-label={t("review.score")} className="flex flex-wrap gap-1">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={score === n}
            disabled={pending}
            onClick={() => pick(n)}
            className={`h-8 w-8 rounded-lg border text-sm font-semibold tabular-nums transition ${
              score === n ? `${scoreColor(n)} border-transparent` : "border-line bg-paper hover:border-ink-soft"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      {shelfId && !pending ? (
        <p className="mt-1.5 text-xs">
          <span className="font-semibold text-moss">✓ {t("search.quickDone", { score: score ?? "" })}</span>{" "}
          <Link href={`/libro/${shelfId}?recensione=1`} className="text-muted underline underline-offset-2 hover:text-ink">
            {t("search.details")}
          </Link>
        </p>
      ) : null}
      {error ? <p className="mt-1 text-xs text-ribbon">{error}</p> : null}
    </div>
  );
}
