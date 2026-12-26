"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { btn } from "@/components/ui";
import { INVITE_COOKIE } from "@/domain/invite";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";

const noSubscribe = () => () => {};
const useOrigin = () => useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");

/** Il mio link d'invito: WhatsApp, email, o copia. Parte dal telefono di chi invita, l'app non manda nulla. */
export function InviteFriends({ handle }: { handle: string }) {
  const { t } = useT();
  const origin = useOrigin();
  const [copied, setCopied] = useState(false);
  const url = `${origin}/invito/${handle}`;
  const message = t("invite.message", { url });
  const share = async () => {
    if (navigator.share) return navigator.share({ title: "Orecchie", text: t("invite.message", { url: "" }).trim(), url }).catch(() => {});
    await copy();
  };
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className="mb-6 rounded-3xl bg-ink p-5 text-paper">
      <p className="font-display text-xl font-semibold">{t("invite.boxTitle")}</p>
      <p className="mt-1 text-sm opacity-75">{t("invite.boxText")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded-full bg-[#25D366] px-5 font-semibold text-ink"
        >
          WhatsApp
        </a>
        <a
          href={`mailto:?subject=${encodeURIComponent(t("invite.mailSubject"))}&body=${encodeURIComponent(message)}`}
          className="inline-flex min-h-11 items-center rounded-full bg-paper px-5 font-semibold text-ink"
        >
          Email
        </a>
        <button type="button" onClick={copy} className="inline-flex min-h-11 items-center rounded-full border border-paper/40 px-5 font-semibold">
          {copied ? t("friends.copied") : t("invite.copy")}
        </button>
        <button type="button" onClick={share} className="inline-flex min-h-11 items-center rounded-full border border-paper/40 px-5 font-semibold">
          {t("invite.share")}
        </button>
      </div>
    </section>
  );
}

/** "Marco ti ha invitato": compare a chi è arrivato da un link, e manda la richiesta con un tocco. */
export function PendingInvite({ handle }: { handle: string }) {
  const { t } = useT();
  const [hidden, setHidden] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const forget = () => {
    document.cookie = `${INVITE_COOKIE}=; path=/; max-age=0`;
  };
  if (hidden) return null;
  return (
    <div className="mb-6 rounded-2xl border border-ribbon/40 bg-ribbon-soft/60 p-4">
      <p className="font-semibold">{t("invite.pending", { handle })}</p>
      {msg ? (
        <p className="mt-1 text-sm">{msg}</p>
      ) : (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={pending}
            className={btn.small}
            onClick={() =>
              start(async () => {
                const r = await actions.requestFriend(handle);
                setMsg(r.ok ? t("friends.sent") : r.error);
                forget();
              })
            }
          >
            {t("friends.add")}
          </button>
          <button
            type="button"
            className="px-2 text-sm text-muted"
            onClick={() => {
              forget();
              setHidden(true);
            }}
          >
            {t("recs.dismiss")}
          </button>
        </div>
      )}
    </div>
  );
}
