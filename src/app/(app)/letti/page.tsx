import Link from "next/link";
import { RankRow, Wall } from "@/components/book-bits";
import { DownloadIcon } from "@/components/icons";
import { LibraryHeader, ViewSwitch } from "@/components/library-header";
import { btn, Empty } from "@/components/ui";
import { pageTitle } from "@/i18n/server";
import { asOnboardedUser } from "@/server/context";
import * as repo from "@/server/repo";

export const generateMetadata = () => pageTitle("nav.read");

export default async function ReadPage({ searchParams }: PageProps<"/letti">) {
  const sp = await searchParams;
  const view = sp.vista === "muro" ? "muro" : "lista";
  const sort = sp.ordine === "data" || sp.ordine === "titolo" ? sp.ordine : "voto";
  const { items, counts, t } = await asOnboardedUser(async ({ tx, userId, t }) => ({
    items: await repo.listShelf(tx, userId, "letto"),
    counts: await repo.shelfCounts(tx, userId),
    t,
  }));
  const sorted =
    sort === "data"
      ? [...items].sort((a, b) => (b.finishedOn ?? "").localeCompare(a.finishedOn ?? ""))
      : sort === "titolo"
        ? [...items].sort((a, b) => a.book.title.localeCompare(b.book.title))
        : items;

  return (
    <div>
      <LibraryHeader active="letto" counts={counts} t={t} />
      {items.length === 0 ? (
        <Empty action={<Link href="/cerca?come=letto" className={btn.primary}>{t("home.addRead")}</Link>}>{t("library.emptyRead")}</Empty>
      ) : (
        <>
          <ViewSwitch
            base="/letti"
            view={view}
            t={t}
            extra={
              view === "muro" ? (
                <>
                  <div className="flex gap-1 text-sm">
                    {(["voto", "data", "titolo"] as const).map((s) => (
                      <Link
                        key={s}
                        href={`/letti?vista=muro&ordine=${s}`}
                        className={`rounded-full px-3 py-1 ${sort === s ? "bg-sunken font-semibold text-ink" : "text-muted"}`}
                      >
                        {t(s === "voto" ? "library.sortScore" : s === "data" ? "library.sortDate" : "library.sortTitle")}
                      </Link>
                    ))}
                  </div>
                  <a href={`/api/sfondo?lista=letti&ordine=${sort}`} download="orecchie-letti.png" className={`${btn.small} ml-auto`} title={t("library.downloadHint")}>
                    <DownloadIcon />
                    {t("library.download")}
                  </a>
                </>
              ) : null
            }
          />
          {view === "muro" ? (
            <Wall items={sorted} showScore={sort === "voto"} sized />
          ) : (
            <ol className="grid grid-cols-1 gap-2">
              {items.map((it, i) => (
                <li key={it.id}>
                  <RankRow item={it} rank={it.score != null ? i + 1 : null} t={t} href={`/libro/${it.id}`} />
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );
}
