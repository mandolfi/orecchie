import Link from "next/link";
import { Cover } from "@/components/cover";
import { Empty, PageTitle, Section } from "@/components/ui";
import { groupByMonth, monthName } from "@/domain/dates";
import { pageTitle } from "@/i18n/server";
import { asOnboardedUser } from "@/server/context";
import * as repo from "@/server/repo";

export const generateMetadata = () => pageTitle("calendar.title");

export default async function CalendarPage({ searchParams }: PageProps<"/calendario">) {
  const sp = await searchParams;
  const { t, locale, read, today } = await asOnboardedUser(async ({ tx, userId, t, locale, today }) => ({
    t,
    locale,
    today,
    read: await repo.listShelf(tx, userId, "letto"),
  }));
  const { years, undated } = groupByMonth(read, (x) => x.finishedOn);
  const thisYear = Number(today.slice(0, 4));
  const allYears = [...new Set([thisYear, ...years.keys()])].sort((a, b) => b - a);
  const year = Number(sp.anno) && allYears.includes(Number(sp.anno)) ? Number(sp.anno) : (allYears.find((y) => years.has(y)) ?? thisYear);
  const months = years.get(year) ?? new Map<number, (typeof read)[number][]>();
  const total = [...months.values()].reduce((a, b) => a + b.length, 0);

  return (
    <div>
      <PageTitle sub={t("calendar.intro")}>{t("calendar.title")}</PageTitle>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {allYears.map((y) => (
          <Link key={y} href={`/calendario?anno=${y}`} className={`rounded-full px-4 py-1.5 font-display text-lg font-semibold ${y === year ? "bg-ink text-paper" : "text-muted hover:text-ink"}`}>
            {y}
          </Link>
        ))}
        <span className="ml-auto text-sm text-muted">{total === 1 ? t("calendar.yearTotal1", { year }) : t("calendar.yearTotal", { year, n: total })}</span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
          const items = months.get(m) ?? [];
          const future = year === thisYear && m > Number(today.slice(5, 7));
          return (
            <div key={m} className={`rounded-2xl border border-line p-3 ${items.length ? "col-span-2 sm:col-span-1" : ""} ${future ? "bg-transparent opacity-50" : "bg-card"}`}>
              <div className="mb-2 flex items-baseline justify-between">
                <p className="font-display text-lg font-semibold capitalize">{monthName(m, locale)}</p>
                {items.length ? <span className="text-sm text-muted">{items.length}</span> : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {items
                  .sort((a, b) => (a.finishedOn ?? "").localeCompare(b.finishedOn ?? ""))
                  .map((it) => (
                    <Link key={it.id} href={`/libro/${it.id}`} title={`${it.book.title} · ${it.finishedOn}`} className="relative transition hover:-translate-y-0.5">
                      <Cover title={it.book.title} url={it.book.coverUrl} genre={it.book.genre} size="sm" />
                      <span className="absolute -bottom-1 -right-1 rounded-full bg-ink px-1.5 text-[10px] font-semibold text-paper">{Number(it.finishedOn!.slice(8))}</span>
                    </Link>
                  ))}
              </div>
            </div>
          );
        })}
      </div>

      <Section title={t("calendar.undated")}>
        <p className="-mt-2 mb-3 text-sm text-muted">{t("calendar.undatedHint")}</p>
        {undated.length === 0 ? (
          <Empty>—</Empty>
        ) : (
          <div className="flex flex-wrap gap-3">
            {undated.map((it) => (
              <Link key={it.id} href={`/libro/${it.id}?recensione=1`} title={it.book.title} className="transition hover:-translate-y-0.5">
                <Cover title={it.book.title} url={it.book.coverUrl} genre={it.book.genre} size="sm" />
              </Link>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}
