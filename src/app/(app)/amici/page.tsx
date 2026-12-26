import Link from "next/link";
import { cookies } from "next/headers";
import { Cover } from "@/components/cover";
import { ScoreBadge } from "@/components/score";
import { Empty, PageTitle, Section } from "@/components/ui";
import { MOODS } from "@/domain/emotions";
import { HANDLE_RE } from "@/domain/handle";
import { INVITE_COOKIE } from "@/domain/invite";
import { pageTitle } from "@/i18n/server";
import { asOnboardedUser } from "@/server/context";
import * as repo from "@/server/repo";
import * as social from "@/server/social";
import { betResult } from "@/domain/social";
import { RecActions } from "../consigli/recs-client";
import { DismissSuggestion } from "./social-client";
import { AddFriend, CopyHandle, FriendButtons } from "./friends-client";
import { InviteFriends, PendingInvite } from "./invite";

export const generateMetadata = () => pageTitle("friends.title");

function Avatar({ url, name }: { url: string | null; name: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" referrerPolicy="no-referrer" className="h-10 w-10 rounded-full" />
  ) : (
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sunken font-semibold">{name.slice(0, 1).toUpperCase()}</span>
  );
}

export default async function FriendsPage() {
  const { t, handle, friends, feed, suggested, bets } = await asOnboardedUser(async ({ tx, userId, t, profile }) => ({
    suggested: await social.receivedSuggestions(tx, userId),
    bets: await social.friendBetList(tx, userId),
    t,
    handle: profile.handle,
    friends: await repo.listFriends(tx, userId),
    feed: await repo.friendsFeed(tx, userId),
  }));
  const invitedBy = (await cookies()).get(INVITE_COOKIE)?.value ?? "";
  // Si propone solo se non è il proprio link e non c'è già un'amicizia o una richiesta.
  const showInvite = HANDLE_RE.test(invitedBy) && invitedBy !== handle && !friends.some((f) => f.handle === invitedBy);
  const incoming = friends.filter((f) => f.status === "in_attesa" && f.direction === "in");
  const outgoing = friends.filter((f) => f.status === "in_attesa" && f.direction === "out");
  const accepted = friends.filter((f) => f.status === "accettata");

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle sub={<>{t("friends.yourHandle", { handle })} <CopyHandle handle={handle} /></>}>{t("friends.title")}</PageTitle>
      {showInvite ? <PendingInvite handle={invitedBy} /> : null}
      <InviteFriends handle={handle} />
      <AddFriend />

      {incoming.length ? (
        <Section title={t("friends.requests")}>
          <ul className="grid grid-cols-1 gap-2">
            {incoming.map((f) => (
              <li key={f.friendshipId} className="flex items-center gap-3 rounded-2xl border border-ribbon/40 bg-ribbon-soft/50 p-3">
                <Avatar url={f.avatarUrl} name={f.displayName} />
                <div className="flex-1">
                  <p className="font-semibold">{f.displayName}</p>
                  <p className="text-sm text-muted">@{f.handle}</p>
                </div>
                <FriendButtons friendshipId={f.friendshipId} kind="incoming" />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {suggested.length ? (
        <Section title={t("social.inbox")}>
          <ul className="grid grid-cols-1 gap-3">
            {suggested.map((s) => (
              <li key={s.id} className="flex gap-4 rounded-2xl border border-line bg-card p-4">
                <Link href={`/scheda/${s.book.id}`} className="self-start" aria-label={s.book.title}>
                  <Cover title={s.book.title} author={s.book.authors[0]} url={s.book.coverUrl} genre={s.book.genre} size="sm" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="text-sm text-muted">{t("social.from", { name: s.from.displayName })}</p>
                  <Link href={`/scheda/${s.book.id}`} className="font-display text-lg font-semibold leading-tight hover:underline">
                    {s.book.title}
                  </Link>
                  <p className="text-sm text-muted">{s.book.authors[0] ?? ""}</p>
                  {s.message ? <p className="mt-1 font-display italic text-ink-soft">“{s.message}”</p> : null}
                  <RecActions bookId={s.book.id} dismissable={false} />
                  <DismissSuggestion id={s.id} />
                </div>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {bets.length ? (
        <Section title={t("social.bets")}>
          <ul className="grid grid-cols-1 gap-2">
            {bets.map((b) => (
              <li key={b.id} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3">
                <Cover title={b.book.title} author={b.book.authors[0]} url={b.book.coverUrl} genre={b.book.genre} size="xs" />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-semibold">{b.book.title}</p>
                  <p className="text-muted">
                    {t(b.mine ? "social.betMine" : "social.betOnMe", { name: b.otherName, guess: b.guess })}
                    {b.score != null ? ` · ${t("social.realScore", { score: b.score })}` : ` · ${t("challenge.open")}`}
                  </p>
                </div>
                {b.score != null ? <span className="shrink-0 text-sm font-semibold">{t(`social.result_${betResult(b.guess, b.score)}`)}</span> : null}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section title={t("friends.list")}>
        {accepted.length === 0 && outgoing.length === 0 ? (
          <Empty>{t("friends.none")}</Empty>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {accepted.map((f) => (
              <li key={f.friendshipId} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3">
                <Avatar url={f.avatarUrl} name={f.displayName} />
                <Link href={`/amici/${f.handle}`} className="flex-1 hover:underline">
                  <p className="font-semibold">{f.displayName}</p>
                  <p className="text-sm text-muted">@{f.handle}</p>
                </Link>
                <FriendButtons friendshipId={f.friendshipId} kind="friend" />
              </li>
            ))}
            {outgoing.map((f) => (
              <li key={f.friendshipId} className="flex items-center gap-3 rounded-2xl border border-dashed border-line p-3">
                <Avatar url={f.avatarUrl} name={f.displayName} />
                <div className="flex-1">
                  <p className="font-semibold">{f.displayName}</p>
                  <p className="text-sm text-muted">
                    @{f.handle} · {t("friends.pending")}
                  </p>
                </div>
                <FriendButtons friendshipId={f.friendshipId} kind="outgoing" />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t("friends.feed")}>
        {feed.length === 0 ? (
          <Empty>{t("friends.feedEmpty")}</Empty>
        ) : (
          <ul className="grid grid-cols-1 gap-3">
            {feed.map((it) => (
              <li key={it.id} className="flex gap-4 rounded-2xl border border-line bg-card p-4">
                <Cover title={it.book.title} author={it.book.authors[0]} url={it.book.coverUrl} genre={it.book.genre} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-muted">
                    <Link href={`/amici/${it.profile.handle}`} className="font-semibold text-ink hover:underline">
                      {it.profile.displayName}
                    </Link>{" "}
                    {t("friends.finished")}
                  </p>
                  <p className="font-display text-lg font-semibold leading-tight">{it.book.title}</p>
                  <p className="text-sm text-muted">{it.book.authors[0] ?? ""}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {it.emotions.slice(0, 3).map((e) => (
                      <span key={e} className="rounded-full bg-sunken px-2 py-0.5 text-[11px]">
                        {t(`emotions.${e}` as never)}
                      </span>
                    ))}
                  </div>
                  {it.note ? <p className="mt-2 font-display italic text-ink-soft">“{it.note}”</p> : null}
                </div>
                <div className="flex flex-col items-center gap-1">
                  {it.mood ? <span className="text-2xl">{MOODS[it.mood - 1]}</span> : null}
                  <ScoreBadge value={it.score} size="sm" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
