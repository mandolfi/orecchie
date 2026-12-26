import Link from "next/link";
import { authorsOf } from "@/components/book-bits";
import { Cover } from "@/components/cover";
import { reasonText } from "@/components/reason";
import { ScoreBadge } from "@/components/score";
import { btn, Chip, Empty, PageTitle, Tabs } from "@/components/ui";
import { READING_LANGUAGES } from "@/domain/languages";
import { pageTitle } from "@/i18n/server";
import { asOnboardedUser } from "@/server/context";
import { pickFromWishlist } from "@/server/recommend";
import * as repo from "@/server/repo";
import { DiscoverButton, RecActions, StartButton } from "./recs-client";

export const generateMetadata = () => pageTitle("recs.title");

export default async function RecsPage({ searchParams }: PageProps<"/consigli">) {
  const sp = await searchParams;
  const mode = sp.modo === "nuovi" ? "nuovi" : "lista";
  const data = await asOnboardedUser(async (ctx) => ({
    t: ctx.t,
    wish: mode === "lista" ? await pickFromWishlist(ctx) : [],
    recs: mode === "nuovi" ? await repo.activeRecommendations(ctx.tx, ctx.userId) : [],
  }));
  const { t } = data;

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle>{t("recs.title")}</PageTitle>
      <Tabs
        active={mode}
        items={[
          { key: "lista", href: "/consigli?modo=lista", label: t("recs.fromWishlist") },
          { key: "nuovi", href: "/consigli?modo=nuovi", label: t("recs.discover") },
        ]}
      />

      {mode === "lista" ? (
        <>
          <p className="mb-4 text-muted">{t("recs.wishIntro")}</p>
          {data.wish.length === 0 ? (
            <Empty action={<Link href="/consigli?modo=nuovi" className={btn.ribbon}>{t("recs.discover")}</Link>}>{t("recs.wishEmpty")}</Empty>
          ) : (
            <ol className="grid grid-cols-1 gap-3">
              {data.wish.map(({ item, prediction }, i) => (
                <li key={item.id} className={`flex gap-4 rounded-2xl border bg-card p-4 ${i === 0 ? "border-ink" : "border-line"}`}>
                  <Link href={`/libro/${item.id}`}>
                    <Cover title={item.book.title} author={item.book.authors[0]} url={item.book.coverUrl} genre={item.book.genre} size={i === 0 ? "md" : "sm"} />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link href={`/libro/${item.id}`} className="font-display text-lg font-semibold leading-tight hover:underline">
                      {item.book.title}
                    </Link>
                    <p className="text-sm text-muted">{authorsOf(item, t)}</p>
                    <p className="mt-1 text-sm text-ink-soft">{reasonText(prediction.reason, t)}</p>
                    {i < 3 ? (
                      <div className="mt-3">
                        <StartButton shelfId={item.id} />
                      </div>
                    ) : null}
                  </div>
                  <ScoreBadge value={prediction.value} title={t("recs.predicted", { value: prediction.value })} />
                </li>
              ))}
            </ol>
          )}
        </>
      ) : (
        <>
          <p className="mb-4 text-muted">{t("recs.discoverIntro")}</p>
          <DiscoverButton hasRecs={data.recs.length > 0} />
          {data.recs.length === 0 ? null : (
            <ul className="mt-6 grid gap-3">
              {data.recs.map(({ rec, book }) => (
                <li key={rec.id} className="flex gap-4 rounded-2xl border border-line bg-card p-4">
                  <Link href={`/scheda/${book.id}`} className="self-start" aria-label={book.title}>
                    <Cover title={book.title} author={book.authors[0]} url={book.coverUrl} genre={book.genre} size="md" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link href={`/scheda/${book.id}`} className="font-display text-lg font-semibold leading-tight hover:underline">
                      {book.title}
                    </Link>
                    <p className="text-sm text-muted">
                      {book.authors[0] ? (
                        <Link href={`/autore/${encodeURIComponent(book.authors[0])}`} className="underline decoration-line underline-offset-4 hover:text-ink">
                          {book.authors.slice(0, 2).join(", ")}
                        </Link>
                      ) : (
                        t("common.unknownAuthor")
                      )}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <Chip>{t(`genres.${book.genre}` as never)}</Chip>
                      {book.language ? <Chip>{READING_LANGUAGES[book.language] ?? book.language}</Chip> : null}
                      {rec.origin === "ai" ? <Chip className="bg-gold-soft text-gold">✦ {t("recs.aiBadge")}</Chip> : null}
                    </div>
                    <p className="mt-2 text-sm text-ink-soft">{rec.reason}</p>
                    <Link href={`/scheda/${book.id}`} className="mt-1 self-start text-sm font-medium text-ribbon hover:underline">
                      {t("book.readSynopsis")} →
                    </Link>
                    <RecActions bookId={book.id} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
