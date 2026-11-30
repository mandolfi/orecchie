import Link from "next/link";
import { MOODS } from "@/domain/emotions";
import type { T } from "@/i18n/t";
import type { ShelfItem } from "@/server/repo";
import { Cover } from "./cover";
import { ScoreBadge } from "./score";

export function authorsOf(item: { book: { authors: string[] } }, t: T) {
  return item.book.authors.length ? item.book.authors.slice(0, 2).join(", ") : t("common.unknownAuthor");
}

/** Muro di copertine. */
export function Wall({ items, hrefBase = "/libro", showScore = false }: { items: ShelfItem[]; hrefBase?: string | null; showScore?: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4 lg:grid-cols-7">
      {items.map((it) => {
        const cover = (
          <div className="relative">
            <Cover title={it.book.title} author={it.book.authors[0]} url={it.book.coverUrl} genre={it.book.genre} size="fill" />
            {showScore && it.score != null ? (
              <span className="absolute -right-1.5 -top-1.5">
                <ScoreBadge value={it.score} size="sm" />
              </span>
            ) : null}
          </div>
        );
        return hrefBase ? (
          <Link key={it.id} href={`${hrefBase}/${it.id}`} className="transition hover:-translate-y-0.5" title={it.book.title}>
            {cover}
          </Link>
        ) : (
          <div key={it.id} title={it.book.title}>
            {cover}
          </div>
        );
      })}
    </div>
  );
}

/** Riga della classifica dei libri letti. */
export function RankRow({ item, rank, t, href }: { item: ShelfItem; rank: number | null; t: T; href: string | null }) {
  const body = (
    <>
      <span className="w-7 shrink-0 text-right font-display text-lg font-semibold text-muted tabular-nums">{rank ?? ""}</span>
      <Cover title={item.book.title} author={item.book.authors[0]} url={item.book.coverUrl} genre={item.book.genre} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-lg font-semibold leading-tight">{item.book.title}</p>
        <p className="truncate text-sm text-muted">{authorsOf(item, t)}</p>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {item.mood ? <span className="text-base leading-none">{MOODS[item.mood - 1]}</span> : null}
          {item.emotions.slice(0, 3).map((e) => (
            <span key={e} className="rounded-full bg-sunken px-2 py-0.5 text-[11px] text-ink-soft">
              {t(`emotions.${e}` as never)}
            </span>
          ))}
        </div>
      </div>
      {item.score != null ? <ScoreBadge value={item.score} /> : <span className="text-xs text-muted">{t("library.notRated")}</span>}
    </>
  );
  const cls = "flex items-center gap-3 rounded-2xl border border-line bg-card p-3 pr-4";
  return href ? (
    <Link href={href} className={`${cls} transition hover:border-ink-soft`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
