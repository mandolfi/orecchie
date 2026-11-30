import Link from "next/link";
import { authorsOf } from "@/components/book-bits";
import { Cover } from "@/components/cover";
import { ScoreBadge } from "@/components/score";
import { Empty, PageTitle, Section } from "@/components/ui";
import { outcome, tally } from "@/domain/challenge";
import { pageTitle } from "@/i18n/server";
import { asOnboardedUser } from "@/server/context";
import * as repo from "@/server/repo";

export const generateMetadata = () => pageTitle("challenge.title");

export default async function ChallengePage() {
  const { t, done, open } = await asOnboardedUser(async ({ tx, userId, t }) => ({
    t,
    done: await repo.finishedBets(tx, userId),
    open: await repo.openBets(tx, userId),
  }));
  const s = tally(done.map((b) => ({ userPrediction: b.userPrediction!, systemPrediction: b.systemPrediction!, score: b.score! })));
  const verdict = s.tu > s.sistema ? t("challenge.leading") : s.tu < s.sistema ? t("challenge.trailing") : t("challenge.even");

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle sub={t("challenge.intro")}>{t("challenge.title")}</PageTitle>

      <div className="rounded-3xl bg-ink p-6 text-paper">
        <div className="flex items-center justify-around gap-4 text-center">
          <div>
            <p className="text-4xl">🙋</p>
            <p className="mt-1 font-display text-6xl font-bold tabular-nums">{s.tu}</p>
            <p className="text-sm opacity-70">{t("challenge.youWon")}</p>
          </div>
          <div className="font-display text-2xl opacity-50">
            vs
            <p className="mt-1 text-xs">
              {s.pari} {t("challenge.ties").toLowerCase()}
            </p>
          </div>
          <div>
            <p className="text-4xl">🤖</p>
            <p className="mt-1 font-display text-6xl font-bold tabular-nums">{s.sistema}</p>
            <p className="text-sm opacity-70">{t("challenge.systemWon")}</p>
          </div>
        </div>
        {done.length ? <p className="mt-5 text-center font-display text-lg italic">{verdict}</p> : null}
      </div>

      {done.length ? (
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl border border-line bg-card p-4">
            <p className="text-muted">{t("challenge.yourError")}</p>
            <p className="font-display text-2xl font-semibold">{t("challenge.points", { n: s.yourError ?? 0 })}</p>
            <p className="mt-1 text-xs text-muted">
              {t("challenge.over", { n: s.over })} · {t("challenge.under", { n: s.under })}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-card p-4">
            <p className="text-muted">{t("challenge.systemError")}</p>
            <p className="font-display text-2xl font-semibold">{t("challenge.points", { n: s.systemError ?? 0 })}</p>
          </div>
        </div>
      ) : null}

      <Section title={t("challenge.open")}>
        {open.length === 0 ? (
          <Empty>{t("challenge.noOpen")}</Empty>
        ) : (
          <ul className="grid grid-cols-1 gap-2">
            {open.map((it) => (
              <li key={it.id}>
                <Link href={`/libro/${it.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3 hover:border-ink-soft">
                  <Cover title={it.book.title} author={it.book.authors[0]} url={it.book.coverUrl} genre={it.book.genre} size="xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{it.book.title}</p>
                    <p className="truncate text-sm text-muted">{authorsOf(it, t)}</p>
                  </div>
                  <span className="flex shrink-0 flex-col items-center gap-0.5 text-[10px]" title={t("bet.youSay")}>
                    {it.userPrediction != null ? (
                      <ScoreBadge value={it.userPrediction} size="sm" />
                    ) : (
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-ribbon font-semibold text-ribbon">?</span>
                    )}
                    🙋
                  </span>
                  <span className="flex shrink-0 flex-col items-center gap-0.5 text-[10px]" title={t("bet.systemSays")}>
                    <ScoreBadge value={it.systemPrediction} size="sm" />
                    🤖
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t("challenge.history")}>
        {done.length === 0 ? (
          <Empty>{t("challenge.noHistory")}</Empty>
        ) : (
          <ul className="grid grid-cols-1 gap-2">
            {done.map((it) => {
              const o = outcome({ userPrediction: it.userPrediction!, systemPrediction: it.systemPrediction!, score: it.score! });
              return (
                <li key={it.id}>
                  <Link href={`/libro/${it.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3 hover:border-ink-soft">
                    <span className="text-2xl">{o === "tu" ? "🎉" : o === "sistema" ? "🤖" : "🤝"}</span>
                    <Cover title={it.book.title} author={it.book.authors[0]} url={it.book.coverUrl} genre={it.book.genre} size="xs" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{it.book.title}</p>
                      <p className="text-xs text-muted">{t("bet.resultLine", { score: it.score!, you: it.userPrediction!, system: it.systemPrediction! })}</p>
                    </div>
                    <ScoreBadge value={it.score} size="sm" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </div>
  );
}
