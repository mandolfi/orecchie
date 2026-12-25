import Link from "next/link";
import { MOODS } from "@/domain/emotions";
import type { T } from "@/i18n/t";
import type { ShelfItem } from "@/server/repo";
import { Cover } from "./cover";
import { ScoreBadge } from "./score";

export function authorsOf(item: { book: { authors: string[] } }, t: T) {
  return item.book.authors.length ? item.book.authors.slice(0, 2).join(", ") : t("common.unknownAuthor");
}

/**
 * Quanto è grande un libro nel muro a collage, in celle (larghezza = altezza in celle):
 * i più amati occupano più spazio.
 */
export function wallSpan(score: number | null): 1 | 2 | 3 {
  if (score == null) return 1;
  if (score >= 10) return 3;
  if (score >= 8) return 2;
  return 1;
}

const SPAN: Record<1 | 2 | 3, string> = {
  1: "",
  2: "col-span-2 row-span-2",
  3: "col-span-3 row-span-3",
};

/**
 * Muro di copertine. Con `sized` diventa un collage: la dimensione segue il voto
 * e la griglia "densa" riempie i buchi con i libri più piccoli.
 */
export function Wall({
  items,
  hrefBase = "/libro",
  showScore = false,
  sized = false,
}: {
  items: ShelfItem[];
  hrefBase?: string | null;
  showScore?: boolean;
  sized?: boolean;
}) {
  return (
    <div className="@container">
      <div
        className={
          sized
            ? "grid grid-flow-row-dense grid-cols-6 gap-1.5 [--cols:6] [--gap:0.375rem] sm:grid-cols-8 sm:gap-2.5 sm:[--cols:8] sm:[--gap:0.625rem] lg:grid-cols-10 lg:[--cols:10]"
            : "grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4 lg:grid-cols-7"
        }
        // Ogni riga è alta una cella e mezza (proporzioni di una copertina): la larghezza della cella
        // si ricava dal contenitore, così un libro 2×2 o 3×3 resta proporzionato.
        style={sized ? { gridAutoRows: "calc((100cqw - (var(--cols) - 1) * var(--gap)) / var(--cols) * 1.5)" } : undefined}
      >
        {items.map((it) => {
          const span = sized ? wallSpan(it.score) : 1;
          const cover = (
            <div className={`relative ${sized ? "h-full" : ""}`}>
              <Cover
                title={it.book.title}
                author={it.book.authors[0]}
                url={it.book.coverUrl}
                genre={it.book.genre}
                size="fill"
                fillHeight={sized}
              />
              {showScore && it.score != null ? (
                <span className={`absolute ${span > 1 ? "right-2 top-2" : "-right-1.5 -top-1.5"}`}>
                  <ScoreBadge value={it.score} size={span > 1 ? "md" : "sm"} />
                </span>
              ) : null}
            </div>
          );
          const cls = `${SPAN[span]} transition hover:-translate-y-0.5`;
          return hrefBase ? (
            <Link key={it.id} href={`${hrefBase}/${it.id}`} className={cls} title={it.book.title}>
              {cover}
            </Link>
          ) : (
            <div key={it.id} className={SPAN[span]} title={it.book.title}>
              {cover}
            </div>
          );
        })}
      </div>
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
