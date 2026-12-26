import Link from "next/link";
import { notFound } from "next/navigation";
import { BackButton } from "@/components/back-button";
import { Cover } from "@/components/cover";
import { ScoreBadge } from "@/components/score";
import { Chip } from "@/components/ui";
import { outcome } from "@/domain/challenge";
import { betResult } from "@/domain/social";
import { formatLong } from "@/domain/dates";
import { emotionsFor, MOODS } from "@/domain/emotions";
import { isGenre } from "@/domain/genres";
import { READING_LANGUAGES } from "@/domain/languages";
import { reasonText } from "@/components/reason";
import { ensureDescription } from "@/server/catalog";
import { asOnboardedUser } from "@/server/context";
import * as repo from "@/server/repo";
import * as social from "@/server/social";
import { SuggestButton } from "@/components/suggest-button";
import { BetPanel, BookActions, ReviewForm } from "./book-client";

export default async function BookPage({ params, searchParams }: PageProps<"/libro/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const data = await asOnboardedUser(async ({ tx, userId, t, locale, today }) => {
    const item = await repo.getShelfItem(tx, userId, id);
    if (item) item.book = await ensureDescription(tx, item.book);
    const friends = item ? await social.acceptedFriends(tx, userId) : [];
    // Le scommesse degli amici su di me si vedono solo dopo il mio voto (lo impone anche il database).
    const bets = item?.score != null ? (await social.friendBetList(tx, userId)).filter((b) => !b.mine && b.book.id === item.bookId) : [];
    return { item, t, locale, today, friends, bets };
  });
  const { item, t, locale, today } = data;
  if (!item) notFound();
  const b = item.book;
  const genre = isGenre(b.genre) ? b.genre : "narrativa";
  const result =
    item.status === "letto" && item.score != null && item.userPrediction != null && item.systemPrediction != null
      ? outcome({ userPrediction: item.userPrediction, systemPrediction: item.systemPrediction, score: item.score })
      : null;
  const openReview = sp.recensione === "1" || (item.status === "letto" && item.score == null);

  return (
    <div className="mx-auto max-w-3xl">
      <BackButton fallback={item.status === "letto" ? "/letti" : item.status === "in_lettura" ? "/in-lettura" : "/da-leggere"} />
      <div className="flex flex-col gap-6 sm:flex-row">
        <Cover title={b.title} author={b.authors[0]} url={b.coverUrl} genre={b.genre} size="xl" className="self-center sm:self-start" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{b.title}</h1>
          {b.subtitle ? <p className="mt-1 text-lg text-ink-soft">{b.subtitle}</p> : null}
          <p className="mt-2 text-muted">
            {b.authors.length
              ? b.authors.map((a, i) => (
                  <span key={a}>
                    {i > 0 ? ", " : null}
                    <Link href={`/autore/${encodeURIComponent(a)}`} className="underline decoration-line underline-offset-4 hover:text-ink hover:decoration-ink">
                      {a}
                    </Link>
                  </span>
                ))
              : t("common.unknownAuthor")}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Chip>{t(`genres.${genre}`)}</Chip>
            {b.language ? <Chip>{READING_LANGUAGES[b.language] ?? b.language}</Chip> : null}
            {b.publishedYear ? <Chip>{b.publishedYear}</Chip> : null}
            {b.pageCount ? <Chip>{t("book.pages", { n: b.pageCount })}</Chip> : null}
          </div>
          <BookActions shelfId={item.id} status={item.status} />
          <SuggestButton bookId={item.bookId} friends={data.friends.map((f) => ({ userId: f.userId, displayName: f.displayName }))} />
          {item.status === "in_lettura" && item.startedOn ? (
            <p className="mt-2 text-sm text-muted">{t("library.startedOn", { date: formatLong(item.startedOn, locale) })}</p>
          ) : null}
        </div>
      </div>

      {item.status === "letto" && item.score != null ? (
        <section className="mt-8 rounded-3xl border border-line bg-card p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold">{t("book.yourReview")}</h2>
              <p className="text-sm text-muted">{item.finishedOn ? t("book.finishedOn", { date: formatLong(item.finishedOn, locale) }) : t("book.beforeApp")}</p>
            </div>
            <div className="flex items-center gap-3">
              {item.mood ? <span className="text-4xl">{MOODS[item.mood - 1]}</span> : null}
              <ScoreBadge value={item.score} size="lg" />
            </div>
          </div>
          {item.emotions.length ? (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {item.emotions.map((e) => (
                <span key={e} className="rounded-full bg-ribbon-soft px-3 py-1 text-sm text-ribbon-strong">
                  {t(`emotions.${e}` as never)}
                </span>
              ))}
            </div>
          ) : null}
          {item.note ? <blockquote className="mt-4 border-l-2 border-ribbon pl-3 font-display text-lg italic">“{item.note}”</blockquote> : null}
        </section>
      ) : null}

      {data.bets.length ? (
        <ul className="mt-4 grid gap-1 rounded-2xl bg-gold-soft p-4 text-sm">
          {data.bets.map((bet) => (
            <li key={bet.id}>
              🎯 {t("social.betOnMe", { name: bet.otherName, guess: bet.guess })} · <strong>{t(`social.result_${betResult(bet.guess, item.score!)}`)}</strong>
            </li>
          ))}
        </ul>
      ) : null}

      {item.systemPrediction != null ? (
        <BetPanel
          shelfId={item.id}
          status={item.status}
          system={item.systemPrediction}
          reason={reasonText(item.systemReason, t)}
          user={item.userPrediction}
          score={item.score}
          result={result}
        />
      ) : null}

      <ReviewForm
        shelfId={item.id}
        open={openReview}
        emotions={emotionsFor(genre)}
        today={today}
        initial={
          item.score != null
            ? { mood: item.mood ?? 3, emotions: item.emotions, score: item.score, note: item.note ?? "", finishedOn: item.finishedOn }
            : null
        }
        alreadyRead={item.status === "letto"}
      />

      {b.description ? (
        <section className="mt-8">
          <h2 className="mb-2 font-display text-xl font-semibold">{t("book.description")}</h2>
          <p className="whitespace-pre-line leading-relaxed text-ink-soft">{b.description}</p>
        </section>
      ) : null}
    </div>
  );
}
