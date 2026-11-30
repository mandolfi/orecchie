import { ImageResponse } from "next/og";
import { GENRE_COLORS, isGenre } from "@/domain/genres";
import { wallpaperGrid } from "@/domain/wallpaper";
import { asUser } from "@/server/context";
import * as repo from "@/server/repo";

/*
 * Sfondo per il telefono: tutte le copertine di una lista in un'immagine verticale.
 * In alto resta spazio libero per l'orologio della schermata di blocco.
 */

const W = 1179;
const H = 2556;
const TOP = 620;
const BOTTOM = 160;
const MAX = 240;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const list = url.searchParams.get("lista") === "da-leggere" ? "da_leggere" : "letto";
  const order = url.searchParams.get("ordine");
  const { items, t } = await asUser(async ({ tx, userId, t }) => ({ items: await repo.listShelf(tx, userId, list), t }));
  const sorted =
    order === "data"
      ? [...items].sort((a, b) => (b.finishedOn ?? "").localeCompare(a.finishedOn ?? ""))
      : order === "titolo"
        ? [...items].sort((a, b) => a.book.title.localeCompare(b.book.title))
        : items;
  const covers = sorted.slice(0, MAX);
  const grid = wallpaperGrid(covers.length, W - 48, H - TOP - BOTTOM, 14);

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", background: "#1F1A17", padding: `${TOP}px 24px ${BOTTOM}px` }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, padding: 14, justifyContent: "center", alignContent: "flex-start", flex: 1 }}>
          {covers.map((it) =>
            it.book.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={it.id}
                src={it.book.coverUrl}
                width={grid.coverWidth}
                height={grid.coverHeight}
                style={{ objectFit: "cover", borderRadius: 4 }}
                alt=""
              />
            ) : (
              <div
                key={it.id}
                style={{
                  width: grid.coverWidth,
                  height: grid.coverHeight,
                  display: "flex",
                  padding: 8,
                  borderRadius: 4,
                  background: isGenre(it.book.genre) ? GENRE_COLORS[it.book.genre] : "#5B4636",
                  color: "white",
                  fontSize: Math.max(10, Math.floor(grid.coverWidth / 8)),
                  lineHeight: 1.15,
                  overflow: "hidden",
                }}
              >
                {it.book.title}
              </div>
            ),
          )}
        </div>
        <div style={{ display: "flex", justifyContent: "center", color: "#F6F1E7", opacity: 0.55, fontSize: 30, letterSpacing: 4 }}>
          {`ORECCHIE · ${(list === "letto" ? t("nav.read") : t("nav.wishlist")).toUpperCase()} · ${items.length}`}
        </div>
      </div>
    ),
    { width: W, height: H, headers: { "Cache-Control": "private, no-store" } },
  );
}
