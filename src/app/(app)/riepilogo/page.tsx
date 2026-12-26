import Link from "next/link";
import { Cover } from "@/components/cover";
import { ScoreBadge } from "@/components/score";
import { Empty, PageTitle, Section } from "@/components/ui";
import { pageTitle } from "@/i18n/server";
import { asOnboardedUser } from "@/server/context";
import { userRecap } from "@/server/recap";
import { ShareRecap } from "./share-recap";

export const generateMetadata = () => pageTitle("recap.title");

export default async function RecapPage({ searchParams }: PageProps<"/riepilogo">) {
  const sp = await searchParams;
  const { t, data } = await asOnboardedUser(async (ctx) => ({ t: ctx.t, data: await userRecap(ctx, typeof sp.anno === "string" ? sp.anno : null) }));
  const current = data.year == null ? "sempre" : String(data.year);

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle>{t("recap.title")}</PageTitle>
      <div className="mb-6 flex flex-wrap gap-1">
        {[...data.years.map(String), "sempre"].map((y) => (
          <Link
            key={y}
            href={`/riepilogo?anno=${y}`}
            className={`rounded-full px-4 py-1.5 font-display text-lg font-semibold ${y === current ? "bg-ink text-paper" : "text-muted hover:text-ink"}`}
          >
            {y === "sempre" ? t("recap.allTime") : y}
          </Link>
        ))}
      </div>

      {data.count === 0 ? (
        <Empty>{t("recap.empty")}</Empty>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3 rounded-3xl bg-ink p-5 text-center text-paper">
            {(
              [
                [data.count, t("recap.books")],
                [data.pages || "—", t("recap.pages")],
                [data.average ?? "—", t("recap.average")],
              ] as const
            ).map(([value, label]) => (
              <div key={label}>
                <p className="font-display text-4xl font-bold tabular-nums">{value}</p>
                <p className="text-xs opacity-70">{label}</p>
              </div>
            ))}
          </div>

          {data.best.length ? (
            <Section title={t("recap.best")}>
              <div className="grid grid-cols-3 gap-4">
                {data.best.map((b) => (
                  <div key={b.title}>
                    <div className="relative">
                      <Cover title={b.title} url={b.coverUrl} genre={b.genre} size="fill" />
                      <span className="absolute -right-1.5 -top-1.5">
                        <ScoreBadge value={b.score} size="sm" />
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm font-semibold leading-tight">{b.title}</p>
                  </div>
                ))}
              </div>
            </Section>
          ) : null}

          <Section title={t("recap.genres")}>
            <p className="text-lg">{data.genres.map((g) => t(`genres.${g}` as never)).join(" · ")}</p>
          </Section>
          {data.emotions.length ? (
            <Section title={t("recap.emotions")}>
              <p className="text-lg">{data.emotions.map((e) => t(`emotions.${e}` as never)).join(" · ")}</p>
            </Section>
          ) : null}
          <ShareRecap year={current} />
        </>
      )}
      {data.year != null && data.undated ? <p className="mt-6 text-sm text-muted">{t("recap.undated", { n: data.undated })}</p> : null}
    </div>
  );
}
