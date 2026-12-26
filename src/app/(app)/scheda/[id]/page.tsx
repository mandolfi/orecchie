import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BackButton } from "@/components/back-button";
import { Cover } from "@/components/cover";
import { reasonText } from "@/components/reason";
import { ScoreBadge } from "@/components/score";
import { Chip } from "@/components/ui";
import { isGenre } from "@/domain/genres";
import { READING_LANGUAGES } from "@/domain/languages";
import { ensureDescription, getBooks } from "@/server/catalog";
import { asOnboardedUser } from "@/server/context";
import * as repo from "@/server/repo";
import * as social from "@/server/social";
import { SuggestButton } from "@/components/suggest-button";
import { RecActions } from "../../consigli/recs-client";

/** Scheda di un libro che non è ancora in libreria (dai consigli, dalla ricerca, dalla pagina autore). */
export default async function BookPreviewPage({ params }: PageProps<"/scheda/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const data = await asOnboardedUser(async ({ tx, userId, t }) => {
    const [found] = await getBooks(tx, [id]);
    if (!found) return { t, shelfId: null, book: null, prediction: null, reason: null, friends: [] };
    const onShelf = (await repo.shelfStatusByBook(tx, userId, [id])).get(id);
    if (onShelf) return { t, shelfId: onShelf.id, book: null, prediction: null, reason: null, friends: [] };
    const book = await ensureDescription(tx, found);
    const rec = (await repo.activeRecommendations(tx, userId)).find((r) => r.book.id === id);
    const friends = (await social.acceptedFriends(tx, userId)).map((f) => ({ userId: f.userId, displayName: f.displayName }));
    return { t, shelfId: null, book, prediction: await repo.predictFor(tx, userId, book), reason: rec?.rec.reason ?? null, friends };
  });
  if (data.shelfId) redirect(`/libro/${data.shelfId}`);
  const { t, book: b, prediction } = data;
  if (!b || !prediction) notFound();
  const genre = isGenre(b.genre) ? b.genre : "narrativa";

  return (
    <div className="mx-auto max-w-3xl">
      <BackButton fallback="/consigli?modo=nuovi" />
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
                    <Link href={`/autore/${encodeURIComponent(a)}`} className="underline decoration-line underline-offset-4 hover:text-ink">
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
          <RecActions bookId={b.id} dismissable={false} />
          <SuggestButton bookId={b.id} friends={data.friends} />
        </div>
      </div>

      <section className="mt-8 flex gap-4 rounded-3xl border border-line bg-card p-5">
        <ScoreBadge value={prediction.value} size="lg" />
        <div className="min-w-0 text-sm">
          <p className="font-semibold">🤖 {t("bet.systemSays")}</p>
          <p className="mt-1 text-muted">{reasonText(prediction.reason, t)}</p>
          {data.reason ? <p className="mt-2 text-ink-soft">{data.reason}</p> : null}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-2 font-display text-xl font-semibold">{t("book.description")}</h2>
        <p className="whitespace-pre-line leading-relaxed text-ink-soft">{b.description ?? t("book.noDescription")}</p>
      </section>
    </div>
  );
}
