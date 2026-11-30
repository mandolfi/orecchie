"use client";

import { useState, useTransition } from "react";
import { btn } from "@/components/ui";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";

export function AddFriend() {
  const { t } = useT();
  const [handle, setHandle] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!handle.trim()) return;
        start(async () => {
          const r = await actions.requestFriend(handle);
          setMsg(r.ok ? { ok: true, text: t("friends.sent") } : { ok: false, text: r.error });
          if (r.ok) setHandle("");
        });
      }}
    >
      <div className="flex-1">
        <input
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          placeholder={t("friends.addPlaceholder")}
          className="min-h-11 w-full rounded-full border border-line bg-card px-4 outline-none focus:border-ink"
        />
        {msg ? <p className={`mt-1 px-4 text-sm ${msg.ok ? "text-moss" : "text-ribbon"}`}>{msg.text}</p> : null}
      </div>
      <button type="submit" disabled={pending} className={`${btn.primary} self-start whitespace-nowrap`}>
        {t("friends.add")}
      </button>
    </form>
  );
}

export function FriendButtons({ friendshipId, kind }: { friendshipId: string; kind: "incoming" | "outgoing" | "friend" }) {
  const { t } = useT();
  const [pending, start] = useTransition();
  const remove = () => start(async () => void (await actions.removeFriend(friendshipId)));
  if (kind === "incoming")
    return (
      <div className="flex gap-2">
        <button type="button" disabled={pending} className={btn.small} onClick={() => start(async () => void (await actions.acceptFriend(friendshipId)))}>
          {t("friends.accept")}
        </button>
        <button type="button" disabled={pending} className="px-2 text-sm text-muted" onClick={remove}>
          {t("friends.decline")}
        </button>
      </div>
    );
  return (
    <button
      type="button"
      disabled={pending}
      className="px-2 text-sm text-muted hover:text-ribbon"
      onClick={() => {
        if (kind === "outgoing" || confirm(`${t("friends.remove")}?`)) remove();
      }}
    >
      {kind === "outgoing" ? t("friends.cancel") : t("friends.remove")}
    </button>
  );
}

export function CopyHandle({ handle }: { handle: string }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="ml-1 text-sm font-medium text-ribbon underline-offset-2 hover:underline"
      onClick={async () => {
        await navigator.clipboard.writeText(`@${handle}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? t("friends.copied") : t("friends.copyInvite")}
    </button>
  );
}
