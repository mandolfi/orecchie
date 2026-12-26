"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";
import { btn } from "./ui";

/** "Te lo consiglio": si scelgono uno o più amici e, se si vuole, due parole. */
export function SuggestButton({ bookId, friends }: { bookId: string; friends: { userId: string; displayName: string }[] }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (sent) return <p className="mt-3 text-sm font-semibold text-moss">✓ {t("social.sent")}</p>;
  if (!open)
    return (
      <button type="button" className={`${btn.small} mt-3`} onClick={() => setOpen(true)}>
        💌 {t("social.suggest")}
      </button>
    );
  if (friends.length === 0)
    return (
      <p className="mt-3 text-sm text-muted">
        {t("social.noFriends")}{" "}
        <Link href="/amici" className="font-medium text-ribbon underline">
          {t("invite.boxTitle")}
        </Link>
      </p>
    );
  return (
    <div className="mt-3 rounded-2xl border border-line bg-card p-3">
      <p className="text-sm font-medium">{t("social.toWhom")}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {friends.map((f) => {
          const on = picked.includes(f.userId);
          return (
            <button
              key={f.userId}
              type="button"
              aria-pressed={on}
              onClick={() => setPicked((p) => (on ? p.filter((x) => x !== f.userId) : [...p, f.userId]))}
              className={`rounded-full border px-3 py-1.5 text-sm ${on ? "border-ink bg-ink text-paper" : "border-line"}`}
            >
              {f.displayName}
            </button>
          );
        })}
      </div>
      <input
        value={message}
        maxLength={140}
        onChange={(e) => setMessage(e.target.value)}
        placeholder={t("social.messagePlaceholder")}
        className="mt-2 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-ink"
      />
      {error ? <p className="mt-1 text-sm text-ribbon">{error}</p> : null}
      <button
        type="button"
        disabled={pending || picked.length === 0}
        className={`${btn.ribbon} mt-2`}
        onClick={() =>
          start(async () => {
            const r = await actions.sendSuggestion(picked, bookId, message);
            if (r.ok) setSent(true);
            else setError(r.error);
          })
        }
      >
        {t("social.send")}
      </button>
    </div>
  );
}
