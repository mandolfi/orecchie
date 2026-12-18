"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useT } from "@/i18n/client";

export function ForgotForm() {
  const { t } = useT();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  if (sent)
    return (
      <div className="mt-8">
        <p className="rounded-xl bg-moss-soft px-4 py-3 text-moss">{t("auth.forgotSent")}</p>
        <Link href="/login" className="mt-6 inline-block font-medium text-ribbon hover:underline">
          {t("auth.backToLogin")}
        </Link>
      </div>
    );
  return (
    <form
      className="mt-8 grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setPending(true);
        // Stessa risposta sia che l'account esista sia che no: non si rivela chi è iscritto.
        await authClient.requestPasswordReset({ email: email.trim(), redirectTo: "/reimposta-password" }).catch(() => null);
        setSent(true);
      }}
    >
      <label>
        <span className="text-sm font-medium">{t("auth.email")}</span>
        <input
          required
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 min-h-12 w-full rounded-xl border border-line bg-card px-4 outline-none focus:border-ink"
        />
      </label>
      <button type="submit" disabled={pending} className="min-h-12 rounded-full bg-ink px-4 font-semibold text-paper disabled:opacity-60">
        {pending ? t("auth.working") : t("auth.forgotSend")}
      </button>
      <Link href="/login" className="text-sm text-muted hover:underline">
        {t("auth.backToLogin")}
      </Link>
    </form>
  );
}
