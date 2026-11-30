import Link from "next/link";
import { authorsOf } from "@/components/book-bits";
import { Cover } from "@/components/cover";
import { LibraryHeader } from "@/components/library-header";
import { btn, Empty } from "@/components/ui";
import { formatLong } from "@/domain/dates";
import { pageTitle } from "@/i18n/server";
import { asOnboardedUser } from "@/server/context";
import * as repo from "@/server/repo";

export const generateMetadata = () => pageTitle("nav.reading");

export default async function ReadingPage() {
  const { items, counts, t, locale } = await asOnboardedUser(async ({ tx, userId, t, locale }) => ({
    items: await repo.listShelf(tx, userId, "in_lettura"),
    counts: await repo.shelfCounts(tx, userId),
    t,
    locale,
  }));
  return (
    <div>
      <LibraryHeader active="in_lettura" counts={counts} t={t} />
      {items.length === 0 ? (
        <Empty action={<Link href="/da-leggere" className={btn.ghost}>{t("nav.wishlist")}</Link>}>{t("library.emptyReading")}</Empty>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => (
            <div key={it.id} className="flex gap-4 rounded-2xl border border-line bg-card p-4">
              <Link href={`/libro/${it.id}`}>
                <Cover title={it.book.title} author={it.book.authors[0]} url={it.book.coverUrl} genre={it.book.genre} size="md" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link href={`/libro/${it.id}`} className="font-display text-lg font-semibold leading-tight hover:underline">
                  {it.book.title}
                </Link>
                <p className="text-sm text-muted">{authorsOf(it, t)}</p>
                {it.startedOn ? <p className="mt-1 text-xs text-muted">{t("library.since", { date: formatLong(it.startedOn, locale) })}</p> : null}
                <Link href={`/libro/${it.id}?recensione=1`} className={`${btn.primary} mt-auto self-start`}>
                  {t("home.finished")}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
