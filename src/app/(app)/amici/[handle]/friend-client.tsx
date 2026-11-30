"use client";

import { useState, useTransition } from "react";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";

export function AddToMine({ bookId }: { bookId: string }) {
  const { t } = useT();
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  if (done) return <span className="flex h-10 w-10 shrink-0 items-center justify-center text-moss">✓</span>;
  return (
    <button
      type="button"
      disabled={pending}
      title={t("friends.addToMine")}
      aria-label={t("friends.addToMine")}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-card text-lg font-medium hover:border-ink-soft"
      onClick={() =>
        start(async () => {
          const r = await actions.addBook({ bookId, status: "da_leggere" });
          if (r.ok) setDone(true);
        })
      }
    >
      +
    </button>
  );
}
