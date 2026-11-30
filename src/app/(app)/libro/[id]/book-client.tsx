"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ScoreBadge } from "@/components/score";
import { btn } from "@/components/ui";
import { XIcon } from "@/components/icons";
import { MOODS, type Emotion } from "@/domain/emotions";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";

type Status = "da_leggere" | "in_lettura" | "letto";

export function BookActions({ shelfId, status }: { shelfId: string; status: Status }) {
  const { t } = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const call = (fn: () => Promise<actions.ActionResult<unknown>>, after?: () => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error);
      else after?.();
    });

  return (
    <div className="mt-5">
      <div className="flex flex-wrap gap-2">
        {status === "da_leggere" ? (
          <button type="button" disabled={pending} className={btn.primary} onClick={() => call(() => actions.startReading(shelfId))}>
            {t("book.startReading")}
          </button>
        ) : null}
        {status === "in_lettura" ? (
          <>
            <Link href={`/libro/${shelfId}?recensione=1`} className={btn.ribbon}>
              {t("book.finishReading")}
            </Link>
            <button type="button" disabled={pending} className={btn.ghost} onClick={() => call(() => actions.backToWishlist(shelfId))}>
              {t("book.backToWish")}
            </button>
          </>
        ) : null}
        {status === "da_leggere" ? (
          <Link href={`/libro/${shelfId}?recensione=1`} className={btn.ghost}>
            {t("book.finishReading")}
          </Link>
        ) : null}
        {status === "letto" ? (
          <Link href={`/libro/${shelfId}?recensione=1`} className={btn.ghost}>
            {t("book.editReview")}
          </Link>
        ) : null}
        <button
          type="button"
          disabled={pending}
          className="min-h-11 px-3 text-sm text-muted underline-offset-2 hover:underline"
          onClick={() => {
            if (confirm(t("book.removeConfirm"))) call(() => actions.removeBook(shelfId), () => router.push("/letti"));
          }}
        >
          {t("book.remove")}
        </button>
      </div>
      {error ? <p className="mt-2 text-sm text-ribbon">{error}</p> : null}
    </div>
  );
}

/** Selettore 1–10 a pulsanti. */
export function ScorePicker({ value, onChange, label }: { value: number | null; onChange: (v: number) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-10 gap-1">
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          onClick={() => onChange(n)}
          className={`aspect-square rounded-xl border font-display text-lg font-semibold tabular-nums transition ${
            value === n ? "border-ink bg-ink text-paper" : value != null && n <= value ? "border-line bg-sunken" : "border-line bg-card hover:border-ink-soft"
          }`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

export function BetPanel({
  shelfId,
  status,
  system,
  reason,
  user,
  score,
  result,
}: {
  shelfId: string;
  status: Status;
  system: number;
  reason: string;
  user: number | null;
  score: number | null;
  result: "tu" | "sistema" | "pari" | null;
}) {
  const { t } = useT();
  const [guess, setGuess] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <section className="mt-8 rounded-3xl border border-line bg-card p-5">
      <h2 className="font-display text-xl font-semibold">{t("bet.title")}</h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-sunken p-4">
          <p className="text-xs uppercase tracking-wide text-muted">🤖 {t("bet.systemSays")}</p>
          <div className="mt-2">
            <ScoreBadge value={system} size="lg" />
          </div>
          <p className="mt-2 text-xs text-muted">{reason}</p>
        </div>
        <div className="rounded-2xl bg-sunken p-4">
          <p className="text-xs uppercase tracking-wide text-muted">🙋 {t("bet.youSay")}</p>
          <div className="mt-2">{user != null ? <ScoreBadge value={user} size="lg" /> : <span className="font-display text-3xl text-muted">?</span>}</div>
          {user != null ? <p className="mt-2 text-xs text-muted">🔒 {t("bet.locked")}</p> : null}
        </div>
      </div>

      {status !== "letto" && user == null ? (
        <div className="mt-5">
          <p className="mb-2 font-medium">{t("bet.yourGuess")}</p>
          <ScorePicker value={guess} onChange={setGuess} label={t("bet.yourGuess")} />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={guess == null || pending}
              className={btn.ribbon}
              onClick={() =>
                start(async () => {
                  const r = await actions.placeBet(shelfId, guess!);
                  if (!r.ok) setError(r.error);
                })
              }
            >
              {t("bet.lock")}
            </button>
            <p className="text-xs text-muted">{t("bet.lockHint")}</p>
          </div>
          {error ? <p className="mt-2 text-sm text-ribbon">{error}</p> : null}
        </div>
      ) : null}

      {status !== "letto" && user != null ? <p className="mt-4 text-sm text-muted">{t("bet.waiting")}</p> : null}

      {result ? (
        <div className="mt-5 rounded-2xl bg-ink p-4 text-paper">
          <p className="font-display text-xl font-semibold">{t(result === "tu" ? "bet.won" : result === "sistema" ? "bet.lost" : "bet.tie")}</p>
          <p className="mt-1 text-sm opacity-80">{t("bet.resultLine", { score: score ?? "", you: user ?? "", system })}</p>
        </div>
      ) : status === "letto" && user == null ? (
        <p className="mt-4 text-sm text-muted">{t("bet.noBet")}</p>
      ) : null}
    </section>
  );
}

interface ReviewInit {
  mood: number;
  emotions: string[];
  score: number;
  note: string;
  finishedOn: string | null;
}

export function ReviewForm({
  shelfId,
  open,
  emotions,
  today,
  initial,
  alreadyRead,
}: {
  shelfId: string;
  open: boolean;
  emotions: Emotion[];
  today: string;
  initial: ReviewInit | null;
  alreadyRead: boolean;
}) {
  const { t } = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [mood, setMood] = useState<number | null>(initial?.mood ?? null);
  const [picked, setPicked] = useState<string[]>(initial?.emotions ?? []);
  const [score, setScore] = useState<number | null>(initial?.score ?? null);
  const [note, setNote] = useState(initial?.note ?? "");
  const initialWhen = initial ? (initial.finishedOn == null ? "nessuna" : initial.finishedOn === today ? "oggi" : "data") : alreadyRead ? "nessuna" : "oggi";
  const [when, setWhen] = useState<"oggi" | "data" | "nessuna">(initialWhen);
  const [date, setDate] = useState(initial?.finishedOn ?? today);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<"tu" | "sistema" | "pari" | null | undefined>(undefined);
  const [pending, start] = useTransition();

  if (!open) return null;
  const close = () => router.replace(pathname, { scroll: false });
  const allEmotions = [...new Set([...emotions, ...picked])];

  function submit() {
    if (!mood) return setError(t("review.needMood"));
    if (!score) return setError(t("review.needScore"));
    start(async () => {
      const r = await actions.saveReview(shelfId, {
        mood,
        emotions: picked,
        score,
        note: note || null,
        finishedOn: when === "oggi" ? today : when === "data" ? date : null,
      });
      if (!r.ok) return setError(r.error);
      if (r.data.outcome) setResult(r.data.outcome);
      else close();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("review.title")}
        onClick={(e) => e.stopPropagation()}
        className="animate-pop max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-3xl"
      >
        {result !== undefined ? (
          <div className="py-8 text-center">
            <p className="text-6xl">{result === "tu" ? "🎉" : result === "sistema" ? "🤖" : "🤝"}</p>
            <p className="mt-4 font-display text-2xl font-semibold">{t(result === "tu" ? "bet.won" : result === "sistema" ? "bet.lost" : "bet.tie")}</p>
            <button type="button" className={`${btn.primary} mt-6`} onClick={close}>
              {t("common.done")}
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold">{t("review.title")}</h2>
              <button type="button" onClick={close} aria-label={t("common.close")} className="rounded-full p-2 text-muted hover:bg-sunken">
                <XIcon />
              </button>
            </div>

            <p className="mt-5 font-medium">{t("review.mood")}</p>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {MOODS.map((m, i) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mood === i + 1}
                  onClick={() => setMood(i + 1)}
                  title={t(`moods.m${i + 1}` as never)}
                  className={`flex aspect-square items-center justify-center rounded-2xl border text-3xl transition ${
                    mood === i + 1 ? "scale-105 border-ink bg-sunken" : "border-line opacity-70 hover:opacity-100"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <p className="mt-5 font-medium">{t("review.emotions")}</p>
            <p className="text-xs text-muted">{t("review.emotionsHint")}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {allEmotions.map((e) => {
                const on = picked.includes(e);
                return (
                  <button
                    key={e}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPicked((p) => (on ? p.filter((x) => x !== e) : [...p, e]))}
                    className={`rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-ribbon bg-ribbon text-white" : "border-line bg-card hover:border-ink-soft"}`}
                  >
                    {t(`emotions.${e}` as never)}
                  </button>
                );
              })}
            </div>

            <p className="mt-5 font-medium">{t("review.score")}</p>
            <div className="mt-2">
              <ScorePicker value={score} onChange={setScore} label={t("review.score")} />
            </div>

            <label className="mt-5 block font-medium" htmlFor="note">
              {t("review.note")}
            </label>
            <input
              id="note"
              value={note}
              maxLength={140}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("review.notePlaceholder")}
              className="mt-2 w-full rounded-xl border border-line bg-paper px-3 py-2.5 outline-none focus:border-ink"
            />

            <p className="mt-5 font-medium">{t("review.when")}</p>
            <div className="mt-2 flex flex-wrap gap-2 text-sm">
              {(["oggi", "data", "nessuna"] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  aria-pressed={when === w}
                  onClick={() => setWhen(w)}
                  className={`rounded-full border px-3 py-1.5 ${when === w ? "border-ink bg-ink text-paper" : "border-line"}`}
                >
                  {t(w === "oggi" ? "review.today" : w === "data" ? "review.pickDate" : "review.noDate")}
                </button>
              ))}
              {when === "data" ? (
                <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} className="rounded-full border border-line bg-paper px-3 py-1.5" />
              ) : null}
            </div>

            {error ? <p className="mt-4 text-sm text-ribbon">{error}</p> : null}
            <button type="button" disabled={pending} onClick={submit} className={`${btn.ribbon} mt-6 w-full`}>
              {pending ? t("common.saving") : t("review.save")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
