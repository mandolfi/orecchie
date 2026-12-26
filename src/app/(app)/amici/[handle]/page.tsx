import { notFound } from "next/navigation";
import { RankRow, Wall } from "@/components/book-bits";
import { Empty, PageTitle, Section, Tabs } from "@/components/ui";
import { asOnboardedUser } from "@/server/context";
import * as repo from "@/server/repo";
import * as social from "@/server/social";
import { Cover } from "@/components/cover";
import { MIN_RATED } from "@/domain/social";
import { FriendBet } from "./friend-bet";
import { AddToMine } from "./friend-client";

export default async function FriendPage({ params, searchParams }: PageProps<"/amici/[handle]">) {
  const { handle } = await params;
  const sp = await searchParams;
  const view = sp.vista === "classifica" ? "classifica" : "muro";
  const data = await asOnboardedUser(async ({ tx, userId, t }) => {
    const other = await repo.getProfileByHandle(tx, decodeURIComponent(handle));
    if (!other) return null;
    const friends = other.userId === userId || (await repo.areFriends(tx, userId, other.userId));
    const all = friends ? await repo.listShelf(tx, other.userId) : [];
    const mine = await repo.shelfStatusByBook(tx, userId, all.map((x) => x.bookId));
    const isFriend = friends && other.userId !== userId;
    const affinity = isFriend && all.length ? await social.affinityWith(tx, userId, other.userId) : null;
    const bets = isFriend ? (await social.friendBetList(tx, userId)).filter((b) => b.mine && b.targetId === other.userId) : [];
    return {
      t,
      other,
      friends,
      all,
      mine: [...mine.keys()],
      affinity,
      canBet: Boolean(isFriend),
      guesses: Object.fromEntries(bets.map((b) => [b.book.id, b.guess])) as Record<string, number>,
    };
  });
  if (!data) notFound();
  const { t, other, all } = data;
  const read = all.filter((x) => x.status === "letto").sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  const reading = all.filter((x) => x.status === "in_lettura");
  const wish = all.filter((x) => x.status === "da_leggere");
  const mine = new Set(data.mine);

  return (
    <div>
      <PageTitle sub={`@${other.handle}`}>{t("friends.wall", { name: other.displayName })}</PageTitle>
      {!data.friends || all.length === 0 ? (
        <Empty>{data.friends ? t("library.emptyRead") : t("friends.privateOrNot")}</Empty>
      ) : (
        <>
          {data.affinity ? (
            <section className="mb-6 rounded-3xl bg-ink p-5 text-paper">
              <p className="text-xs uppercase tracking-widest opacity-60">{t("social.affinity")}</p>
              {data.affinity.percent == null ? (
                <p className="mt-2">{t("social.affinityNotYet", { n: MIN_RATED })}</p>
              ) : (
                <p className="mt-1 font-display text-5xl font-bold">{data.affinity.percent}%</p>
              )}
              {data.affinity.common.length ? (
                <>
                  <p className="mt-3 text-sm opacity-75">{t("social.inCommon", { n: data.affinity.common.length })}</p>
                  <ul className="mt-2 grid gap-1 text-sm">
                    {data.affinity.common.slice(0, 6).map((c) => (
                      <li key={c.bookKey} className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 truncate">{c.title}</span>
                        <span className="shrink-0 tabular-nums">
                          {t("common.you")} {c.mine} · {other.displayName.split(" ")[0]} {c.theirs}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </section>
          ) : null}
          <Tabs
            active={view}
            items={[
              { key: "muro", href: `/amici/${other.handle}?vista=muro`, label: t("library.wall") },
              { key: "classifica", href: `/amici/${other.handle}?vista=classifica`, label: t("friends.theirRanking") },
            ]}
          />
          {view === "muro" ? (
            <Wall items={read} hrefBase={null} showScore sized />
          ) : (
            <ol className="grid grid-cols-1 gap-2">
              {read.map((it, i) => (
                <li key={it.id} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <RankRow item={it} rank={it.score != null ? i + 1 : null} t={t} href={null} />
                  </div>
                  {!mine.has(it.bookId) ? <AddToMine bookId={it.bookId} /> : null}
                </li>
              ))}
            </ol>
          )}
          {reading.length ? (
            <Section title={t("friends.theirReading")}>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {reading.map((it) => (
                  <li key={it.id} className="flex gap-4 rounded-2xl border border-line bg-card p-4">
                    <Cover title={it.book.title} author={it.book.authors[0]} url={it.book.coverUrl} genre={it.book.genre} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="font-display font-semibold leading-tight">{it.book.title}</p>
                      <p className="truncate text-sm text-muted">{it.book.authors[0] ?? ""}</p>
                      {data.canBet ? <FriendBet targetId={other.userId} bookId={it.bookId} guess={data.guesses[it.bookId] ?? null} /> : null}
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
          {wish.length ? (
            <Section title={t("friends.theirWish")}>
              <Wall items={wish} hrefBase={null} />
            </Section>
          ) : null}
        </>
      )}
    </div>
  );
}
