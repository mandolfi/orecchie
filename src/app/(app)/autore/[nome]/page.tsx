import Link from "next/link";
import { BackButton } from "@/components/back-button";
import { RankRow } from "@/components/book-bits";
import { Cover } from "@/components/cover";
import { reasonText } from "@/components/reason";
import { ScoreBadge } from "@/components/score";
import { Chip, Empty, PageTitle, Section } from "@/components/ui";
import { READING_LANGUAGES } from "@/domain/languages";
import { authorPage } from "@/server/author";
import { asOnboardedUser } from "@/server/context";
import { RecActions } from "../../consigli/recs-client";

export async function generateMetadata({ params }: PageProps<"/autore/[nome]">) {
  const { nome } = await params;
  return { title: `${decodeURIComponent(nome)} · Orecchie` };
}

export default async function AuthorPage({ params }: PageProps<"/autore/[nome]">) {
  const { nome } = await params;
  const author = decodeURIComponent(nome).slice(0, 200);
  const { t, data } = await asOnboardedUser(async (ctx) => ({ t: ctx.t, data: await authorPage(ctx, author) }));

  return (
    <div className="mx-auto max-w-3xl">
      <BackButton fallback="/letti" />
      <PageTitle>{author}</PageTitle>

      {data.mine.length ? (
        <Section title={t("author.inLibrary")}>
          <ol className="grid grid-cols-1 gap-2">
            {data.mine.map((it) => (
              <li key={it.id}>
                <RankRow item={it} rank={null} t={t} href={`/libro/${it.id}`} />
              </li>
            ))}
          </ol>
        </Section>
      ) : null}

      <Section title={t("author.more")}>
        <p className="-mt-2 mb-4 text-sm text-muted">{t("author.moreHint")}</p>
        {data.others.length === 0 ? (
          <Empty>{data.catalogDown ? t("search.unavailable") : t("author.none")}</Empty>
        ) : (
          <ul className="grid grid-cols-1 gap-3">
            {data.others.map(({ book, prediction }) => (
              <li key={book.id} className="flex gap-4 rounded-2xl border border-line bg-card p-4">
                <Link href={`/scheda/${book.id}`} className="self-start" aria-label={book.title}>
                  <Cover title={book.title} author={book.authors[0]} url={book.coverUrl} genre={book.genre} size="sm" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link href={`/scheda/${book.id}`} className="font-display text-lg font-semibold leading-tight hover:underline">
                    {book.title}
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Chip>{t(`genres.${book.genre}` as never)}</Chip>
                    {book.language ? <Chip>{READING_LANGUAGES[book.language] ?? book.language}</Chip> : null}
                    {book.publishedYear ? <Chip>{book.publishedYear}</Chip> : null}
                  </div>
                  <p className="mt-2 text-sm text-ink-soft">{reasonText(prediction.reason, t)}</p>
                  <RecActions bookId={book.id} dismissable={false} />
                </div>
                <ScoreBadge value={prediction.value} title={t("recs.predicted", { value: prediction.value })} />
              </li>
            ))}
          </ul>
        )}
      </Section>
      <p className="mt-8 text-center text-sm">
        <Link href="/consigli?modo=nuovi" className="font-medium text-ribbon hover:underline">
          {t("home.helpMe")} →
        </Link>
      </p>
    </div>
  );
}
