import { notFound } from "next/navigation";
import { RankRow, Wall } from "@/components/book-bits";
import { Empty, PageTitle, Section, Tabs } from "@/components/ui";
import { asOnboardedUser } from "@/server/context";
import * as repo from "@/server/repo";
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
    return { t, other, friends, all, mine: [...mine.keys()] };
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
              <Wall items={reading} hrefBase={null} />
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
