import Link from "next/link";
import { authorsOf, Wall } from "@/components/book-bits";
import { Cover } from "@/components/cover";
import { DownloadIcon } from "@/components/icons";
import { LibraryHeader, ViewSwitch } from "@/components/library-header";
import { ScoreBadge } from "@/components/score";
import { btn, Chip, Empty } from "@/components/ui";
import { READING_LANGUAGES } from "@/domain/languages";
import { pageTitle } from "@/i18n/server";
import { asOnboardedUser } from "@/server/context";
import * as repo from "@/server/repo";

export const generateMetadata = () => pageTitle("nav.wishlist");

export default async function WishlistPage({ searchParams }: PageProps<"/da-leggere">) {
  const sp = await searchParams;
  const view = sp.vista === "muro" ? "muro" : "lista";
  const sort = sp.ordine === "previsione" ? "previsione" : "aggiunti";
  const { items, counts, t } = await asOnboardedUser(async ({ tx, userId, t }) => ({
    items: await repo.listShelf(tx, userId, "da_leggere"),
    counts: await repo.shelfCounts(tx, userId),
    t,
  }));
  const sorted = sort === "previsione" ? [...items].sort((a, b) => (b.systemPrediction ?? 0) - (a.systemPrediction ?? 0)) : items;

  return (
    <div>
      <LibraryHeader active="da_leggere" counts={counts} t={t} />
      {items.length === 0 ? (
        <Empty action={<Link href="/consigli" className={btn.ribbon}>{t("home.helpMe")}</Link>}>{t("library.emptyWish")}</Empty>
      ) : (
        <>
          <ViewSwitch
            base="/da-leggere"
            view={view}
            t={t}
            extra={
              <>
                <div className="flex gap-1 text-sm">
                  {(["aggiunti", "previsione"] as const).map((s) => (
                    <Link
                      key={s}
                      href={`/da-leggere?vista=${view}&ordine=${s}`}
                      className={`rounded-full px-3 py-1 ${sort === s ? "bg-sunken font-semibold text-ink" : "text-muted"}`}
                    >
                      {t(s === "aggiunti" ? "library.sortAdded" : "library.sortSystem")}
                    </Link>
                  ))}
                </div>
                {view === "muro" ? (
                  <a href="/api/sfondo?lista=da-leggere" download="orecchie-da-leggere.png" className={`${btn.small} ml-auto`} title={t("library.downloadHint")}>
                    <DownloadIcon />
                    {t("library.download")}
                  </a>
                ) : null}
              </>
            }
          />
          {view === "muro" ? (
            <Wall items={sorted} />
          ) : (
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {sorted.map((it) => (
                <li key={it.id}>
                  <Link href={`/libro/${it.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3 transition hover:border-ink-soft">
                    <Cover title={it.book.title} author={it.book.authors[0]} url={it.book.coverUrl} genre={it.book.genre} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-lg font-semibold leading-tight">{it.book.title}</p>
                      <p className="truncate text-sm text-muted">{authorsOf(it, t)}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <Chip>{t(`genres.${it.book.genre}` as never)}</Chip>
                        {it.book.language ? <Chip>{READING_LANGUAGES[it.book.language] ?? it.book.language}</Chip> : null}
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1 text-[10px] uppercase tracking-wide text-muted">
                      <ScoreBadge value={it.systemPrediction} size="sm" title={t("bet.systemSays")} />
                      {it.userPrediction != null ? <ScoreBadge value={it.userPrediction} size="sm" title={t("bet.youSay")} /> : <span>{t("challenge.toBet")}</span>}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
