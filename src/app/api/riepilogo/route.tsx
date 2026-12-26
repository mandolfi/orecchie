import { ImageResponse } from "next/og";
import { GENRE_COLORS, isGenre } from "@/domain/genres";
import { asUser } from "@/server/context";
import { userRecap } from "@/server/recap";

/* L'immagine del riepilogo, in formato verticale da storia (1080×1920). */

export async function GET(request: Request) {
  const wanted = new URL(request.url).searchParams.get("anno");
  const { t, data, name } = await asUser(async (ctx) => ({ t: ctx.t, data: await userRecap(ctx, wanted), name: ctx.profile.displayName.split(" ")[0] }));
  const heading = data.year == null ? t("recap.headingAll") : t("recap.heading", { year: data.year });
  const number = (value: string | number, label: string) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 300 }}>
      <div style={{ fontSize: 110, fontWeight: 700 }}>{String(value)}</div>
      <div style={{ fontSize: 30, opacity: 0.65 }}>{label}</div>
    </div>
  );
  const line = (label: string, value: string) =>
    value ? (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 46 }}>
        <div style={{ fontSize: 28, opacity: 0.55, letterSpacing: 4 }}>{label.toUpperCase()}</div>
        <div style={{ fontSize: 40, marginTop: 10, textAlign: "center" }}>{value}</div>
      </div>
    ) : null;

  return new ImageResponse(
    (
      <div style={{ width: 1080, height: 1920, display: "flex", flexDirection: "column", alignItems: "center", background: "#1F1A17", color: "#F6F1E7", padding: "110px 60px" }}>
        <div style={{ fontSize: 34, color: "#E58B7E", letterSpacing: 6 }}>{`ORECCHIE · ${name.toUpperCase()}`}</div>
        <div style={{ fontSize: 76, fontWeight: 700, marginTop: 30, textAlign: "center" }}>{heading}</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 30, marginTop: 70 }}>
          {number(data.count, t("recap.books"))}
          {data.pages ? number(data.pages, t("recap.pages")) : null}
          {data.average != null ? number(data.average, t("recap.average")) : null}
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 36, marginTop: 80 }}>
          {data.best.map((b) =>
            b.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={b.title} src={b.coverUrl} width={280} height={420} style={{ objectFit: "cover", borderRadius: 10 }} alt="" />
            ) : (
              <div
                key={b.title}
                style={{ display: "flex", width: 280, height: 420, padding: 24, borderRadius: 10, fontSize: 36, background: isGenre(b.genre) ? GENRE_COLORS[b.genre] : "#5B4636" }}
              >
                {b.title}
              </div>
            ),
          )}
        </div>
        {line(t("recap.genres"), data.genres.map((g) => t(`genres.${g}` as never)).join(" · "))}
        {line(t("recap.emotions"), data.emotions.map((e) => t(`emotions.${e}` as never)).join(" · "))}
      </div>
    ),
    { width: 1080, height: 1920, headers: { "Cache-Control": "private, no-store" } },
  );
}
