"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Cover } from "@/components/cover";
import { QuickScore } from "@/components/quick-score";
import { btn, Chip } from "@/components/ui";
import { GENRES } from "@/domain/genres";
import { READING_LANGUAGES } from "@/domain/languages";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";

type Status = "da_leggere" | "in_lettura" | "letto";

export function SearchView({ defaultStatus, initialQuery, firstLanguage }: { defaultStatus: Status; initialQuery: string; firstLanguage: string }) {
  const { t } = useT();
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState<Status>(defaultStatus);
  const [hits, setHits] = useState<actions.SearchHit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searching, startSearch] = useTransition();
  const [adding, startAdd] = useTransition();
  const [added, setAdded] = useState<Record<string, string>>({});
  const [manual, setManual] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // Dopo un voto veloce si è pronti per il titolo successivo: testo selezionato, si scrive sopra.
  const readyForNext = () => {
    input.current?.focus();
    input.current?.select();
  };

  function search(q = query) {
    if (q.trim().length < 2) return;
    startSearch(async () => {
      setError(null);
      const r = await actions.searchBooks(q);
      if (r.ok) setHits(r.data);
      else {
        setHits([]);
        setError(r.error);
      }
    });
  }

  useEffect(() => {
    if (initialQuery) search(initialQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function afterAdd(shelfId: string, st: Status) {
    // Un libro letto va subito recensito: un minuto, finché il ricordo è fresco.
    if (st === "letto") router.push(`/libro/${shelfId}?recensione=1`);
  }

  function add(bookId: string) {
    startAdd(async () => {
      const r = await actions.addBook({ bookId, status });
      if (!r.ok) return setError(r.error);
      setAdded((a) => ({ ...a, [bookId]: r.data.shelfId }));
      afterAdd(r.data.shelfId, status);
    });
  }

  const statusLabel: Record<Status, string> = { letto: t("search.asRead"), in_lettura: t("search.asReading"), da_leggere: t("search.asWish") };

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
        className="flex gap-2"
      >
        <input
          ref={input}
          autoFocus
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("search.placeholder")}
          className="min-h-12 min-w-0 flex-1 rounded-full border border-line bg-card px-5 text-lg outline-none focus:border-ink"
        />
        <button type="submit" disabled={searching} className={btn.primary}>
          {searching ? t("search.searching") : t("search.button")}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">{t("search.addAs")}:</span>
        {(["letto", "in_lettura", "da_leggere"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            onClick={() => setStatus(s)}
            className={`rounded-full border px-3 py-1.5 font-medium ${status === s ? "border-ink bg-ink text-paper" : "border-line bg-card"}`}
          >
            {statusLabel[s]}
          </button>
        ))}
      </div>

      {status === "letto" ? <p className="mt-3 text-sm text-muted">{t("search.quickHint")}</p> : null}

      {error ? <p className="mt-4 rounded-xl bg-ribbon-soft px-4 py-3 text-sm text-ribbon-strong">{error}</p> : null}

      {hits && hits.length === 0 && !error ? <p className="mt-6 text-muted">{t("search.noResults")}</p> : null}

      <ul className="mt-6 grid gap-2">
        {hits?.map((h) => {
          const shelfId = added[h.id] ?? h.shelfId;
          return (
            <li key={h.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-card p-3">
              <Link href={`/scheda/${h.id}`} aria-label={h.title}>
                <Cover title={h.title} author={h.authors[0]} url={h.coverUrl} genre={h.genre} size="sm" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/scheda/${h.id}`} className="line-clamp-2 font-display text-lg font-semibold leading-tight hover:underline">
                  {h.title}
                </Link>
                <p className="truncate text-sm text-muted">{h.authors.join(", ") || t("common.unknownAuthor")}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {h.language ? <Chip>{READING_LANGUAGES[h.language] ?? h.language}</Chip> : null}
                  {h.publishedYear ? <Chip>{h.publishedYear}</Chip> : null}
                  <Chip>{t(`genres.${h.genre}` as never)}</Chip>
                </div>
              </div>
              {status === "letto" && h.shelfStatus !== "letto" ? null : shelfId ? (
                <Link href={`/libro/${shelfId}`} className={btn.small}>
                  {added[h.id] ? `✓ ${t("search.open")}` : t("search.onShelf")}
                </Link>
              ) : (
                <button type="button" disabled={adding} onClick={() => add(h.id)} className={btn.small}>
                  + {statusLabel[status]}
                </button>
              )}
              {status === "letto" && h.shelfStatus !== "letto" ? (
                <div className="basis-full pl-[4.75rem]">
                  <QuickScore bookId={h.id} onDone={readyForNext} />
                  <button type="button" disabled={adding} onClick={() => add(h.id)} className="mt-1 text-xs text-muted underline underline-offset-2 hover:text-ink">
                    {t("search.fullReview")}
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      <div className="mt-8">
        {manual ? (
          <ManualForm status={status} firstLanguage={firstLanguage} initialTitle={query} onAdded={afterAdd} />
        ) : (
          <button type="button" onClick={() => setManual(true)} className="text-sm font-medium text-ribbon underline-offset-2 hover:underline">
            {t("search.manual")}
          </button>
        )}
      </div>
    </div>
  );
}

function ManualForm({
  status,
  firstLanguage,
  initialTitle,
  onAdded,
}: {
  status: Status;
  firstLanguage: string;
  initialTitle: string;
  onAdded: (id: string, st: Status) => void;
}) {
  const { t } = useT();
  const [title, setTitle] = useState(initialTitle);
  const [author, setAuthor] = useState("");
  const [genre, setGenre] = useState<(typeof GENRES)[number]>("narrativa");
  const [language, setLanguage] = useState(firstLanguage);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const field = "w-full rounded-xl border border-line bg-paper px-3 py-2.5 outline-none focus:border-ink";

  return (
    <form
      className="grid grid-cols-1 gap-3 rounded-2xl border border-line bg-card p-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await actions.addManualBook({ title, author, genre, language, status });
          if (!r.ok) return setError(r.error);
          setDone(r.data.shelfId);
          onAdded(r.data.shelfId, status);
        });
      }}
    >
      <label className="sm:col-span-2">
        <span className="text-sm text-muted">{t("search.manualTitle")}</span>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
      </label>
      <label className="sm:col-span-2">
        <span className="text-sm text-muted">{t("search.manualAuthor")}</span>
        <input value={author} onChange={(e) => setAuthor(e.target.value)} className={field} />
      </label>
      <label>
        <span className="text-sm text-muted">{t("search.manualGenre")}</span>
        <select value={genre} onChange={(e) => setGenre(e.target.value as typeof genre)} className={field}>
          {GENRES.map((g) => (
            <option key={g} value={g}>
              {t(`genres.${g}`)}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="text-sm text-muted">{t("search.manualLanguage")}</span>
        <select value={language} onChange={(e) => setLanguage(e.target.value)} className={field}>
          {Object.entries(READING_LANGUAGES).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {error ? <p className="text-sm text-ribbon sm:col-span-2">{error}</p> : null}
      <div className="sm:col-span-2">
        {done ? (
          <Link href={`/libro/${done}`} className={btn.ghost}>
            ✓ {t("search.open")}
          </Link>
        ) : (
          <button type="submit" disabled={pending} className={btn.primary}>
            {t("search.manualAdd")}
          </button>
        )}
      </div>
    </form>
  );
}
