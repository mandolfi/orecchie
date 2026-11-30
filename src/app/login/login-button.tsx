"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useT } from "@/i18n/client";

export function LoginButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t } = useT();

  async function signIn() {
    setPending(true);
    setError(null);
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: "/" });
    if (error) {
      setError(t("login.failed"));
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={signIn}
        disabled={pending}
        className="mt-6 flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-ink px-4 font-semibold text-paper hover:bg-ink-soft disabled:opacity-60"
      >
        {pending ? t("login.opening") : t("login.button")}
      </button>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-ribbon">
          {error}
        </p>
      ) : null}
    </>
  );
}
