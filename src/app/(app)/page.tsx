import Link from "next/link";
import { cookies } from "next/headers";
import { tally } from "@/domain/challenge";
import { authorsOf, Wall } from "@/components/book-bits";
import { Cover } from "@/components/cover";
import { ScoreBadge } from "@/components/score";
import { btn, Empty, Section } from "@/components/ui";
import { SparkIcon } from "@/components/icons";
import { formatLong } from "@/domain/dates";
import { HANDLE_RE } from "@/domain/handle";
import { INVITE_COOKIE } from "@/domain/invite";
import { asOnboardedUser } from "@/server/context";
import * as repo from "@/server/repo";
import * as social from "@/server/social";

export default async function HomePage() {
  const data = await asOnboardedUser(async ({ tx, userId, profile, t, locale }) => {
    const [reading, read, counts, bets, open] = await Promise.all([
      repo.listShelf(tx, userId, "in_lettura"),
      repo.listShelf(tx, userId, "letto"),
      repo.shelfCounts(tx, userId),
      repo.finishedBets(tx, userId),
      repo.openBets(tx, userId),
    ]);
    const recent = [...read]
      .sort((a, b) => (b.reviewedAt?.getTime() ?? b.addedAt.getTime()) - (a.reviewedAt?.getTime() ?? a.addedAt.getTime()))
      .slice(0, 7);
    const score = tally(
      bets.map((b) => ({ userPrediction: b.userPrediction!, systemPrediction: b.systemPrediction!, score: b.score! })),
    );
    const suggested = (await social.receivedSuggestions(tx, userId)).length;
    return { name: profile.displayName.split(" ")[0], reading, recent, counts, score, openCount: open.length, t, locale, suggested };
  });
  const { t, locale } = data;
  const invitedBy = (await cookies()).get(INVITE_COOKIE)?.value ?? "";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight">{t("home.greeting", { name: data.name })}</h1>
          <p className="mt-1 text-muted">
            {t("home.stats", { read: data.counts.letto, reading: data.counts.in_lettura, wish: data.counts.da_leggere })}
          </p>
        </div>
        <Link href="/consigli" className={btn.ribbon}>
          <SparkIcon width={18} height={18} />
          {t("home.helpMe")}
        </Link>
      </div>

      {HANDLE_RE.test(invitedBy) ? (
        <Link href="/amici" className="mt-6 block rounded-2xl border border-ribbon/40 bg-ribbon-soft/60 p-4 font-semibold">
          {t("invite.pending", { handle: invitedBy })} →
        </Link>
      ) : null}

      {data.suggested ? (
        <Link href="/amici" className="mt-6 block rounded-2xl border border-ribbon/40 bg-ribbon-soft/60 p-4 font-semibold">
          💌 {t("social.homeSuggested", { n: data.suggested })} →
        </Link>
      ) : null}

      <Section title={t("home.readingNow")}>
        {data.reading.length === 0 ? (
          <Empty action={<Link href="/da-leggere" className={btn.ghost}>{t("nav.wishlist")}</Link>}>{t("home.nothingReading")}</Empty>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {data.reading.map((it) => (
              <div key={it.id} className="flex gap-4 rounded-2xl border border-line bg-card p-4">
                <Link href={`/libro/${it.id}`}>
                  <Cover title={it.book.title} author={it.book.authors[0]} url={it.book.coverUrl} genre={it.book.genre} size="md" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link href={`/libro/${it.id}`} className="font-display text-xl font-semibold leading-tight hover:underline">
                    {it.book.title}
                  </Link>
                  <p className="text-sm text-muted">{authorsOf(it, t)}</p>
                  {it.startedOn ? <p className="mt-1 text-xs text-muted">{t("library.startedOn", { date: formatLong(it.startedOn, locale) })}</p> : null}
                  <div className="mt-2 flex items-center gap-3 text-xs text-muted">
                    {it.systemPrediction != null ? (
                      <span className="flex items-center gap-1.5">
                        🤖 <ScoreBadge value={it.systemPrediction} size="sm" />
                      </span>
                    ) : null}
                    {it.userPrediction != null ? (
                      <span className="flex items-center gap-1.5">
                        🙋 <ScoreBadge value={it.userPrediction} size="sm" />
                      </span>
                    ) : null}
                  </div>
                  <Link href={`/libro/${it.id}?recensione=1`} className={`${btn.primary} mt-auto self-start`}>
                    {t("home.finished")}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title={t("nav.challenge")} action={<Link href="/sfida" className="text-sm font-medium text-ribbon">{t("common.seeAll")}</Link>}>
        <Link href="/sfida" className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-card p-4 transition hover:border-ink-soft">
          <div className="flex items-center gap-6">
            <div className="text-center">
              <p className="font-display text-3xl font-bold">{data.score.tu}</p>
              <p className="text-xs uppercase tracking-wide text-muted">{t("common.you")}</p>
            </div>
            <span className="font-display text-xl text-muted">–</span>
            <div className="text-center">
              <p className="font-display text-3xl font-bold">{data.score.sistema}</p>
              <p className="text-xs uppercase tracking-wide text-muted">{t("common.system")}</p>
            </div>
          </div>
          <p className="text-right text-sm text-muted">
            {t("home.openBets")}: <strong className="text-ink">{data.openCount}</strong>
          </p>
        </Link>
      </Section>

      <Section title={t("home.recentlyRead")} action={<Link href="/letti?vista=muro" className="text-sm font-medium text-ribbon">{t("common.seeAll")}</Link>}>
        {data.recent.length === 0 ? (
          <Empty action={<Link href="/cerca?come=letto" className={btn.primary}>{t("home.addRead")}</Link>}>{t("home.noRead")}</Empty>
        ) : (
          <Wall items={data.recent} showScore />
        )}
      </Section>
    </div>
  );
}
