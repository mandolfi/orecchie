"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { HANDLE_RE } from "@/domain/handle";
import { authClient } from "@/lib/auth-client";
import { useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/t";

type Mode = "signin" | "signup";

/** Codici d'errore di Better Auth → messaggi nostri. */
const ERRORS: Record<string, MessageKey> = {
  INVALID_USERNAME_OR_PASSWORD: "auth.errInvalid",
  INVALID_EMAIL_OR_PASSWORD: "auth.errInvalid",
  USERNAME_IS_ALREADY_TAKEN: "auth.errTaken",
  USERNAME_TOO_SHORT: "auth.errUsername",
  USERNAME_TOO_LONG: "auth.errUsername",
  INVALID_USERNAME: "auth.errUsername",
  USER_ALREADY_EXISTS: "auth.errEmailTaken",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "auth.errEmailTaken",
  PASSWORD_TOO_SHORT: "auth.errPassword",
  INVALID_EMAIL: "auth.errEmail",
};

const field = "mt-1 min-h-12 w-full rounded-xl border border-line bg-card px-4 outline-none focus:border-ink";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function AuthForm({ initialMode, canReset }: { initialMode: Mode; canReset: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [v, setV] = useState({ identifier: "", name: "", username: "", email: "", password: "" });

  const fail = (code?: string) => {
    setError(t((code && ERRORS[code]) || "auth.errGeneric"));
    setPending(false);
  };

  async function google() {
    setPending(true);
    setError(null);
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: "/" });
    if (error) fail(error.code);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    if (mode === "signin") {
      const id = v.identifier.trim();
      const { error } = id.includes("@")
        ? await authClient.signIn.email({ email: id, password: v.password, callbackURL: "/" })
        : await authClient.signIn.username({ username: id.toLowerCase().replace(/^@/, ""), password: v.password, callbackURL: "/" });
      if (error) return fail(error.code);
    } else {
      const username = v.username.trim().toLowerCase().replace(/^@/, "");
      if (!HANDLE_RE.test(username)) return fail("INVALID_USERNAME");
      if (v.password.length < 8) return fail("PASSWORD_TOO_SHORT");
      const { error } = await authClient.signUp.email({
        name: v.name.trim() || username,
        email: v.email.trim(),
        password: v.password,
        username,
        callbackURL: "/",
      });
      if (error) return fail(error.code);
    }
    router.push("/");
    router.refresh();
  }

  const switchTo = (m: Mode) => {
    setMode(m);
    setError(null);
  };

  return (
    <div className="mt-8">
      <div role="tablist" className="grid grid-cols-2 rounded-full border border-line bg-card p-1 text-sm font-semibold">
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => switchTo(m)}
            className={`rounded-full py-2 ${mode === m ? "bg-ink text-paper" : "text-muted"}`}
          >
            {t(m === "signin" ? "auth.tabSignIn" : "auth.tabSignUp")}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={google}
        disabled={pending}
        className="mt-6 flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-line bg-card px-4 font-semibold hover:border-ink-soft disabled:opacity-60"
      >
        <GoogleIcon />
        {t("auth.google")}
      </button>

      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-widest text-muted">
        <span className="h-px flex-1 bg-line" />
        {t("auth.or")}
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={submit} className="grid gap-4">
        {mode === "signin" ? (
          <label>
            <span className="text-sm font-medium">{t("auth.identifier")}</span>
            <input
              required
              autoComplete="username"
              autoCapitalize="none"
              value={v.identifier}
              onChange={(e) => setV({ ...v, identifier: e.target.value })}
              className={field}
            />
          </label>
        ) : (
          <>
            <label>
              <span className="text-sm font-medium">{t("auth.name")}</span>
              <input autoComplete="name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className={field} />
            </label>
            <label>
              <span className="text-sm font-medium">{t("auth.username")}</span>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 mt-0.5 -translate-y-1/2 text-muted">@</span>
                <input
                  required
                  autoComplete="username"
                  autoCapitalize="none"
                  value={v.username}
                  onChange={(e) => setV({ ...v, username: e.target.value.toLowerCase() })}
                  className={`${field} pl-8`}
                />
              </div>
              <span className="mt-1 block text-xs text-muted">{t("auth.usernameHint")}</span>
            </label>
            <label>
              <span className="text-sm font-medium">{t("auth.email")}</span>
              <input required type="email" autoComplete="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className={field} />
              <span className="mt-1 block text-xs text-muted">{t("auth.emailHint")}</span>
            </label>
          </>
        )}
        <label>
          <span className="text-sm font-medium">{t("auth.password")}</span>
          <input
            required
            type="password"
            minLength={mode === "signup" ? 8 : undefined}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            value={v.password}
            onChange={(e) => setV({ ...v, password: e.target.value })}
            className={field}
          />
          {mode === "signup" ? <span className="mt-1 block text-xs text-muted">{t("auth.passwordHint")}</span> : null}
        </label>

        {error ? (
          <p role="alert" className="rounded-xl bg-ribbon-soft px-4 py-3 text-sm text-ribbon-strong">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="min-h-12 rounded-full bg-ink px-4 font-semibold text-paper hover:bg-ink-soft disabled:opacity-60"
        >
          {pending ? t("auth.working") : t(mode === "signin" ? "auth.signIn" : "auth.signUp")}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <button type="button" className="font-medium text-ribbon hover:underline" onClick={() => switchTo(mode === "signin" ? "signup" : "signin")}>
          {t(mode === "signin" ? "auth.noAccount" : "auth.haveAccount")}
        </button>
        {mode === "signin" && canReset ? (
          <Link href="/password-dimenticata" className="text-muted hover:text-ink hover:underline">
            {t("auth.forgot")}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
