import { Empty, PageTitle, Section } from "@/components/ui";
import { ScoreBadge } from "@/components/score";
import { GENRE_COLORS, isGenre } from "@/domain/genres";
import { quizTopGenres } from "@/domain/onboarding";
import { pageTitle } from "@/i18n/server";
import { asOnboardedUser } from "@/server/context";
import { readerContext, tasteSummary } from "@/server/recommend";
import { RedoQuiz, RefreshPortrait } from "./taste-client";

export const generateMetadata = () => pageTitle("taste.title");

export default async function TastePage() {
  const data = await asOnboardedUser(async (ctx) => {
    const reader = await readerContext(ctx);
    const summary = reader.taste.count > 0 || reader.quizLiked.length > 0 ? await tasteSummary(ctx) : null;
    return { t: ctx.t, taste: reader.taste, summary, quiz: ctx.profile.onboarding ? quizTopGenres(ctx.profile.onboarding) : [] };
  });
  const { t, taste } = data;
  const maxGenre = Math.max(1, ...taste.genres.map((g) => g.count));

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle>{t("taste.title")}</PageTitle>

      <section className="rounded-3xl bg-ink p-6 text-paper">
        <p className="text-xs uppercase tracking-widest opacity-60">{t("taste.portrait")}</p>
        <p className="mt-3 font-display text-xl leading-snug sm:text-2xl">{data.summary ?? t("taste.noPortrait")}</p>
        {data.summary ? <RefreshPortrait /> : null}
      </section>

      {taste.count === 0 ? (
        <div className="mt-8">
          <Empty>{t("taste.empty")}</Empty>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line bg-card p-4">
              <p className="text-sm text-muted">{t("taste.average")}</p>
              <div className="mt-2">
                <ScoreBadge value={taste.average} size="lg" />
              </div>
            </div>
            <div className="rounded-2xl border border-line bg-card p-4">
              <p className="text-sm text-muted">{t("taste.favorite")}</p>
              <p className="mt-2 font-display text-lg font-semibold leading-tight">{taste.favorite ?? "—"}</p>
            </div>
          </div>

          <Section title={t("taste.genres")}>
            <ul className="grid grid-cols-1 gap-2">
              {taste.genres.map((g) => (
                <li key={g.genre} className="flex items-center gap-3">
                  <span className="w-36 shrink-0 text-sm font-medium">{t(`genres.${g.genre}`)}</span>
                  <span className="h-3 flex-1 overflow-hidden rounded-full bg-sunken">
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${(g.count / maxGenre) * 100}%`, background: isGenre(g.genre) ? GENRE_COLORS[g.genre] : "#555" }}
                    />
                  </span>
                  <span className="w-16 text-right text-sm tabular-nums text-muted">
                    {g.count} · {g.average}
                  </span>
                </li>
              ))}
            </ul>
          </Section>

          {taste.emotions.length ? (
            <Section title={t("taste.emotions")}>
              <div className="flex flex-wrap gap-2">
                {taste.emotions.map((e, i) => (
                  <span key={e.emotion} className="rounded-full bg-ribbon-soft px-3 py-1.5 text-ribbon-strong" style={{ fontSize: `${Math.max(0.85, 1.25 - i * 0.08)}rem` }}>
                    {t(`emotions.${e.emotion}`)} <span className="opacity-60">×{e.count}</span>
                  </span>
                ))}
              </div>
            </Section>
          ) : null}

          {taste.authors.length ? (
            <Section title={t("taste.authors")}>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {taste.authors.map((a) => (
                  <li key={a.author} className="flex items-center justify-between rounded-2xl border border-line bg-card px-4 py-3">
                    <span className="font-medium">{a.author}</span>
                    <span className="flex items-center gap-2 text-sm text-muted">
                      {t(a.count === 1 ? "common.book" : "common.books", { n: a.count })}
                      <ScoreBadge value={a.average} size="sm" />
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </>
      )}

      <Section title={t("taste.quiz")}>
        <div className="flex flex-wrap gap-2">
          {data.quiz.map((g) => (
            <span key={g} className="rounded-full bg-sunken px-3 py-1 text-sm">
              {t(`genres.${g}`)}
            </span>
          ))}
        </div>
        <RedoQuiz />
      </Section>
    </div>
  );
}
