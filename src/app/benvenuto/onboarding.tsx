"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Cover } from "@/components/cover";
import { CheckIcon } from "@/components/icons";
import { LanguageEditor } from "@/components/language-editor";
import { btn } from "@/components/ui";
import { QUIZ_ROUNDS, type QuizAnswer } from "@/domain/onboarding";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";

type Step = "lingue" | "quiz" | "fine";

export function Onboarding({ name, initialLanguages, startAtQuiz }: { name: string; initialLanguages: string[]; startAtQuiz: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const [step, setStep] = useState<Step>(startAtQuiz ? "quiz" : "lingue");
  const [langs, setLangs] = useState(initialLanguages);
  const [round, setRound] = useState(0);
  const [cards, setCards] = useState<actions.QuizCard[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, QuizAnswer>>({});
  const [liked, setLiked] = useState<{ key: string; genre: string }[]>([]);
  const [readCount, setReadCount] = useState(0);
  const [addLiked, setAddLiked] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function loadRound() {
    start(async () => {
      setError(null);
      const r = await actions.quizRound();
      if (!r.ok) return setError(r.error);
      if (r.data.cards.length === 0) return setStep("fine");
      setRound(r.data.round);
      setCards(r.data.cards);
      setAnswers({});
    });
  }

  useEffect(() => {
    if (step === "quiz" && !cards) loadRound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  function toggle(key: string, a: QuizAnswer) {
    setAnswers((cur) => {
      const next = { ...cur };
      if (next[key] === a) delete next[key];
      else next[key] = a;
      return next;
    });
  }

  function submitRound() {
    if (!cards) return;
    start(async () => {
      const r = await actions.answerQuiz(
        cards.map((c) => c.key),
        answers,
      );
      if (!r.ok) return setError(r.error);
      setLiked((l) => [...l, ...cards.filter((c) => answers[c.key] === "vorrei").map((c) => ({ key: c.key, genre: c.genre }))]);
      setReadCount((n) => n + cards.filter((c) => answers[c.key] === "letto").length);
      if (round + 1 >= QUIZ_ROUNDS) {
        setStep("fine");
        return;
      }
      const next = await actions.quizRound();
      if (!next.ok) return setError(next.error);
      if (next.data.cards.length === 0) return setStep("fine");
      setRound(next.data.round);
      setCards(next.data.cards);
      setAnswers({});
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function finish(skip = false) {
    start(async () => {
      const r = skip ? await actions.skipOnboarding() : await actions.finishOnboarding({ addLiked });
      if (!r.ok) return setError(r.error);
      router.push("/");
      router.refresh();
    });
  }

  const topGenres = Object.entries(
    liked.reduce<Record<string, number>>((acc, l) => ({ ...acc, [l.genre]: (acc[l.genre] ?? 0) + 1 }), {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([g]) => g);

  return (
    <div>
      <p className="font-display text-lg italic text-muted">{t("common.appName")}</p>

      {step === "lingue" ? (
        <section className="animate-pop">
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">{t("home.greeting", { name })} 👋</h1>
          <h2 className="mt-6 font-display text-2xl font-semibold">{t("onboarding.langsTitle")}</h2>
          <p className="mb-4 mt-1 text-muted">{t("onboarding.langsHint")}</p>
          <LanguageEditor value={langs} onChange={setLangs} />
          {error ? <p className="mt-3 text-sm text-ribbon">{error}</p> : null}
          <button
            type="button"
            disabled={pending}
            className={`${btn.ribbon} mt-8`}
            onClick={() =>
              start(async () => {
                const r = await actions.saveReadingLanguages(langs);
                if (!r.ok) return setError(r.error);
                setStep("quiz");
              })
            }
          >
            {t("onboarding.langsNext")} →
          </button>
        </section>
      ) : null}

      {step === "quiz" ? (
        <section>
          <div className="mt-2 flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-muted">{t("onboarding.question", { n: round + 1, total: QUIZ_ROUNDS })}</p>
            <button type="button" className="text-sm text-muted underline-offset-2 hover:underline" onClick={() => finish(true)}>
              {t("onboarding.skipQuiz")}
            </button>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sunken">
            <div className="h-full rounded-full bg-ribbon transition-all" style={{ width: `${(round / QUIZ_ROUNDS) * 100}%` }} />
          </div>
          <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{t("onboarding.quizTitle")}</h1>
          <p className="mt-1 text-muted">{t("onboarding.quizHint")}</p>

          {error ? <p className="mt-4 text-sm text-ribbon">{error}</p> : null}

          {!cards ? (
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="aspect-[2/3] animate-pulse rounded bg-sunken" />
              ))}
            </div>
          ) : (
            <div key={round} className="animate-pop mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {cards.map((c) => {
                const a = answers[c.key];
                return (
                  <div key={c.key} className="flex flex-col">
                    <button
                      type="button"
                      aria-pressed={a === "vorrei"}
                      onClick={() => toggle(c.key, "vorrei")}
                      className={`relative rounded-md transition ${a === "vorrei" ? "-translate-y-1 ring-4 ring-ribbon ring-offset-2 ring-offset-paper" : a === "letto" ? "ring-4 ring-moss ring-offset-2 ring-offset-paper" : ""}`}
                    >
                      <Cover title={c.title} author={c.author} url={c.coverUrl} genre={c.genre} size="fill" />
                      {a ? (
                        <span className={`absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-white ${a === "vorrei" ? "bg-ribbon" : "bg-moss"}`}>
                          <CheckIcon />
                        </span>
                      ) : null}
                    </button>
                    <p className="mt-2 line-clamp-2 font-display font-semibold leading-tight">{c.title}</p>
                    <p className="truncate text-xs text-muted">{c.author}</p>
                    <div className="mt-2 flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggle(c.key, "vorrei")}
                        className={`rounded-full border px-2 py-1.5 text-xs font-semibold ${a === "vorrei" ? "border-ribbon bg-ribbon text-white" : "border-line bg-card"}`}
                      >
                        {t("onboarding.wouldRead")}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggle(c.key, "letto")}
                        className={`rounded-full border px-2 py-1.5 text-xs ${a === "letto" ? "border-moss bg-moss text-white" : "border-line text-muted"}`}
                      >
                        {t("onboarding.alreadyRead")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-10 flex justify-end">
            <button type="button" disabled={pending || !cards} className={btn.primary} onClick={submitRound}>
              {pending ? t("common.loading") : round + 1 >= QUIZ_ROUNDS ? t("onboarding.finish") : `${t("onboarding.nextQuestion")} →`}
            </button>
          </div>
        </section>
      ) : null}

      {step === "fine" ? (
        <section className="animate-pop">
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">{t("onboarding.resultTitle")}</h1>
          {topGenres.length === 0 ? (
            <p className="mt-4 text-lg text-muted">{t("onboarding.resultNone")}</p>
          ) : (
            <>
              <p className="mt-6 text-muted">{t("onboarding.resultGenres")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {topGenres.map((g, i) => (
                  <span key={g} className={`rounded-full px-4 py-2 font-display font-semibold ${i === 0 ? "bg-ribbon text-lg text-white" : "bg-sunken"}`}>
                    {t(`genres.${g}` as never)}
                  </span>
                ))}
              </div>
            </>
          )}
          {liked.length ? (
            <label className="mt-8 flex items-start gap-3 rounded-2xl border border-line bg-card p-4">
              <input type="checkbox" checked={addLiked} onChange={(e) => setAddLiked(e.target.checked)} className="mt-1 h-5 w-5 accent-ribbon" />
              <span>{t("onboarding.resultAdd", { n: liked.length })}</span>
            </label>
          ) : null}
          {readCount ? <p className="mt-4 text-sm text-muted">{t("onboarding.resultRead", { n: readCount })}</p> : null}
          {error ? <p className="mt-3 text-sm text-ribbon">{error}</p> : null}
          <button type="button" disabled={pending} className={`${btn.ribbon} mt-8`} onClick={() => finish()}>
            {pending ? t("common.loading") : t("onboarding.start")} →
          </button>
        </section>
      ) : null}
    </div>
  );
}
