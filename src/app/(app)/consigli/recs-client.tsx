"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { btn } from "@/components/ui";
import { SparkIcon } from "@/components/icons";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";

export function DiscoverButton({ hasRecs }: { hasRecs: boolean }) {
  const { t } = useT();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        className={btn.ribbon}
        onClick={() =>
          start(async () => {
            setMsg(null);
            const r = await actions.discover();
            if (!r.ok) setMsg(r.error);
            else if (r.data.count === 0) setMsg(t("recs.discoverFailed"));
          })
        }
      >
        <SparkIcon width={18} height={18} className={pending ? "animate-spin" : ""} />
        {pending ? t("recs.discovering") : hasRecs ? t("recs.discoverMore") : t("recs.discoverButton")}
      </button>
      {msg ? <p className="mt-3 text-sm text-ribbon">{msg}</p> : null}
    </div>
  );
}

export function RecActions({ bookId }: { bookId: string }) {
  const { t } = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="mt-auto pt-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          className={btn.small}
          onClick={() =>
            start(async () => {
              const r = await actions.addBook({ bookId, status: "da_leggere" });
              if (!r.ok) setError(r.error);
              else router.push(`/libro/${r.data.shelfId}`);
            })
          }
        >
          + {t("recs.addWish")}
        </button>
        <button
          type="button"
          disabled={pending}
          className="min-h-9 px-2 text-sm text-muted hover:text-ink"
          onClick={() =>
            start(async () => {
              await actions.dismissRec(bookId);
            })
          }
        >
          {t("recs.dismiss")}
        </button>
      </div>
      {error ? <p className="mt-1 text-sm text-ribbon">{error}</p> : null}
    </div>
  );
}

export function StartButton({ shelfId }: { shelfId: string }) {
  const { t } = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={btn.small}
      onClick={() =>
        start(async () => {
          const r = await actions.startReading(shelfId);
          if (r.ok) router.push(`/libro/${shelfId}`);
        })
      }
    >
      📖 {t("recs.startThis")}
    </button>
  );
}
