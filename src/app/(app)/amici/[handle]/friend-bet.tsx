"use client";

import { useState, useTransition } from "react";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";

/** Indovina il voto che l'amico darà. Un tocco, poi resta bloccato. */
export function FriendBet({ targetId, bookId, guess }: { targetId: string; bookId: string; guess: number | null }) {
  const { t } = useT();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (guess != null) return <p className="mt-2 text-sm font-semibold">🔒 {t("social.youBet", { guess })}</p>;
  return (
    <div className="mt-2">
      <p className="text-sm text-muted">{t("social.betQuestion")}</p>
      <div className="mt-1 flex flex-wrap gap-1">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            disabled={pending}
            className="h-8 w-8 rounded-lg border border-line bg-paper text-sm font-semibold hover:border-ink"
            onClick={() =>
              start(async () => {
                const r = await actions.placeFriendBet(targetId, bookId, n);
                if (!r.ok) setError(r.error);
              })
            }
          >
            {n}
          </button>
        ))}
      </div>
      {error ? <p className="mt-1 text-xs text-ribbon">{error}</p> : null}
    </div>
  );
}
