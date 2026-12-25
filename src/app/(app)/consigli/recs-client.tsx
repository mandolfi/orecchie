"use client";

import Link from "next/link";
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

export function RecActions({ bookId, dismissable = true }: { bookId: string; dismissable?: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);

  // Nascondere la scheda intera (il <li> che la contiene) quando si scarta il consiglio.
  if (hidden) return <HideParent />;

  if (added)
    return (
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-3 text-sm">
        <span className="font-medium text-moss">✓ {t("recs.added")}</span>
        <Link href={`/libro/${added}`} className="text-muted underline-offset-2 hover:underline">
          {t("search.open")}
        </Link>
      </div>
    );

  return (
    <div className="mt-auto pt-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          className={btn.small}
          onClick={() =>
            start(async () => {
              // Si resta sui consigli: il libro va in Da leggere e basta.
              const r = await actions.addBook({ bookId, status: "da_leggere", stay: true });
              if (!r.ok) setError(r.error);
              else setAdded(r.data.shelfId);
            })
          }
        >
          + {t("recs.addWish")}
        </button>
        <button
          type="button"
          disabled={pending}
          className={btn.small}
          onClick={() =>
            start(async () => {
              const r = await actions.addBook({ bookId, status: "letto", stay: true });
              if (!r.ok) setError(r.error);
              else router.push(`/libro/${r.data.shelfId}?recensione=1`);
            })
          }
        >
          ✓ {t("recs.alreadyRead")}
        </button>
        {dismissable ? (
          <button
            type="button"
            disabled={pending}
            className="min-h-9 px-2 text-sm text-muted hover:text-ink"
            onClick={() => {
              setHidden(true);
              void actions.dismissRec(bookId);
            }}
          >
            {t("recs.dismiss")}
          </button>
        ) : null}
      </div>
      {error ? <p className="mt-1 text-sm text-ribbon">{error}</p> : null}
    </div>
  );
}

/** Nasconde l'elemento della lista che contiene questo componente. */
function HideParent() {
  return <span ref={(el) => void el?.closest("li")?.setAttribute("hidden", "")} hidden />;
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
