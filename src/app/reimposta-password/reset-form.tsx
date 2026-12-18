"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useT } from "@/i18n/client";

export function ResetForm({ token }: { token: string | null }) {
  const { t } = useT();
  const [password, setPassword] = useState("");
  const [state, setState] = useState<"form" | "done" | "invalid">(token ? "form" : "invalid");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (state !== "form")
    return (
      <div className="mt-6">
        <p className={`rounded-xl px-4 py-3 ${state === "done" ? "bg-moss-soft text-moss" : "bg-ribbon-soft text-ribbon-strong"}`}>
          {t(state === "done" ? "auth.resetDone" : "auth.resetInvalid")}
        </p>
        <Link href={state === "done" ? "/login" : "/password-dimenticata"} className="mt-6 inline-block font-medium text-ribbon hover:underline">
          {state === "done" ? t("auth.backToLogin") : t("auth.forgotTitle")}
        </Link>
      </div>
    );

  return (
    <form
      className="mt-6 grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (password.length < 8) return setError(t("auth.errPassword"));
        setPending(true);
        const { error } = await authClient.resetPassword({ newPassword: password, token: token! });
        setPending(false);
        if (error) setState("invalid");
        else setState("done");
      }}
    >
      <label>
        <span className="text-sm font-medium">{t("auth.resetNew")}</span>
        <input
          required
          type="password"
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 min-h-12 w-full rounded-xl border border-line bg-card px-4 outline-none focus:border-ink"
        />
        <span className="mt-1 block text-xs text-muted">{t("auth.passwordHint")}</span>
      </label>
      {error ? <p className="text-sm text-ribbon">{error}</p> : null}
      <button type="submit" disabled={pending} className="min-h-12 rounded-full bg-ink px-4 font-semibold text-paper disabled:opacity-60">
        {pending ? t("auth.working") : t("auth.resetSave")}
      </button>
    </form>
  );
}
