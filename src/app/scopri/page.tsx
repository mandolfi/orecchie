import Link from "next/link";
import { Cover } from "@/components/cover";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { ScoreBadge } from "@/components/score";
import { MOODS } from "@/domain/emotions";
import { SEED_BY_KEY, seedTitle } from "@/domain/seeds";
import { getT } from "@/i18n/server";
import { landingCovers } from "@/server/landing";

export async function generateMetadata() {
  const { t } = await getT();
  return {
    title: `Orecchie · ${t("landing.heroKicker")}`,
    description: t("landing.heroSub"),
    openGraph: { title: "Orecchie", description: t("landing.heroSub"), type: "website" },
  };
}

/** I libri del muro dimostrativo: titoli famosi, copertine disegnate col colore del genere. */
const WALL = [
  ["tolkien-lotr", 10],
  ["christie-orient", 9],
  ["garcia-solitudine", 9],
  ["herbert-dune", 8],
  ["austen-orgoglio", 8],
  ["ferrante-amica", 9],
  ["orwell-1984", 10],
  ["eco-rosa", 8],
  ["harari-sapiens", 7],
  ["saintexupery-principe", 10],
  ["king-it", 6],
  ["zafon-ombra", 9],
] as const;

const FEATURES = [
  { icon: "😍", title: "landing.f1Title", text: "landing.f1Text" },
  { icon: "🖼️", title: "landing.f2Title", text: "landing.f2Text" },
  { icon: "🤖", title: "landing.f3Title", text: "landing.f3Text" },
  { icon: "✨", title: "landing.f4Title", text: "landing.f4Text" },
  { icon: "📅", title: "landing.f5Title", text: "landing.f5Text" },
  { icon: "👋", title: "landing.f6Title", text: "landing.f6Text" },
] as const;

export default async function LandingPage() {
  const { t, locale } = await getT();
  const covers = await landingCovers(
    WALL.map(([key]) => key),
    locale,
  ).catch(() => new Map<string, string>());
  const wall = WALL.map(([key, score]) => ({ seed: SEED_BY_KEY.get(key)!, score, cover: covers.get(key) ?? null }));

  return (
    <div className="overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Logo href="/scopri" />
          <LanguageSwitch className="ml-auto" />
          <Link href="/login" className="hidden text-sm font-medium text-ink-soft hover:text-ink sm:inline">
            {t("landing.navLogin")}
          </Link>
          <Link href="/login?modo=registrati" className="whitespace-nowrap rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-ink-soft">
            {t("landing.navStart")}
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
        <div>
          <p className="inline-flex rounded-full bg-ribbon-soft px-3 py-1 text-sm font-semibold text-ribbon-strong">{t("landing.heroKicker")}</p>
          <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">{t("landing.heroTitle")}</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">{t("landing.heroSub")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login?modo=registrati" className="inline-flex min-h-12 items-center rounded-full bg-ribbon px-6 font-semibold text-white shadow-sm hover:bg-ribbon-strong">
              {t("landing.heroCta")} →
            </Link>
            <a href="#come-funziona" className="inline-flex min-h-12 items-center rounded-full border border-line bg-card px-6 font-semibold text-ink-soft hover:border-ink-soft">
              {t("landing.heroCta2")}
            </a>
          </div>
          <p className="mt-4 text-sm text-muted">{t("landing.heroNote")}</p>
        </div>

        {/* Muro dimostrativo con una recensione in primo piano */}
        <div className="relative">
          <div className="grid rotate-[-3deg] grid-cols-4 gap-3 rounded-3xl bg-ink p-5 shadow-2xl sm:gap-4 sm:p-6">
            {wall.map(({ seed, score, cover }) => (
              <div key={seed.key} className="relative">
                <Cover title={seedTitle(seed, locale)} author={seed.author} genre={seed.genre} url={cover} size="fill" />
                <span className="absolute -right-1.5 -top-1.5">
                  <ScoreBadge value={score} size="sm" />
                </span>
              </div>
            ))}
          </div>
          <div className="absolute -bottom-8 -left-2 w-64 rotate-[2deg] rounded-2xl border border-line bg-card p-4 shadow-xl sm:-left-8">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("landing.mockFeel")}</p>
            <div className="mt-2 flex justify-between text-2xl">
              {MOODS.map((m, i) => (
                <span key={m} className={i === 4 ? "scale-125" : "opacity-40"}>
                  {m}
                </span>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {(["meraviglia", "epicita", "non_smettevo"] as const).map((e) => (
                <span key={e} className="rounded-full bg-ribbon px-2 py-0.5 text-[11px] text-white">
                  {t(`emotions.${e}`)}
                </span>
              ))}
            </div>
          </div>
          <div className="absolute -right-2 -top-5 rotate-[4deg] rounded-full bg-gold px-4 py-2 font-display text-sm font-semibold text-white shadow-lg sm:-right-6">
            🙋 {t("landing.mockBet")} 🤖
          </div>
        </div>
      </section>

      {/* Funzionalità */}
      <section id="come-funziona" className="border-y border-line bg-card/70">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title} className="rounded-3xl border border-line bg-paper p-6">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-card text-2xl shadow-sm">{f.icon}</span>
                <h2 className="mt-4 font-display text-xl font-semibold">{t(f.title)}</h2>
                <p className="mt-2 leading-relaxed text-ink-soft">{t(f.text)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Tre passi */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="text-center font-display text-3xl font-semibold tracking-tight sm:text-4xl">{t("landing.stepsTitle")}</h2>
        <ol className="mx-auto mt-10 grid max-w-4xl gap-6 sm:grid-cols-3">
          {(["landing.step1", "landing.step2", "landing.step3"] as const).map((k, i) => (
            <li key={k} className="relative rounded-3xl border border-line bg-card p-6 pt-10">
              <span className="absolute -top-5 left-6 flex h-10 w-10 items-center justify-center rounded-full bg-ink font-display text-lg font-semibold text-paper">
                {i + 1}
              </span>
              <p className="leading-relaxed">{t(k)}</p>
            </li>
          ))}
        </ol>
        <blockquote className="mx-auto mt-16 max-w-2xl text-center font-display text-2xl italic leading-snug text-ink-soft">{t("landing.quote")}</blockquote>
      </section>

      {/* Chiamata finale */}
      <section className="px-4 pb-16 sm:px-6">
        <div className="mx-auto max-w-6xl rounded-[2rem] bg-ink px-6 py-14 text-center text-paper">
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">{t("landing.finalTitle")}</h2>
          <Link href="/login?modo=registrati" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-ribbon px-7 font-semibold text-white hover:bg-ribbon-strong">
            {t("landing.finalCta")} →
          </Link>
          <p className="mt-4 text-sm opacity-60">{t("landing.heroNote")}</p>
        </div>
      </section>

      <footer className="border-t border-line px-4 py-8 text-center text-sm text-muted">
        <p>{t("landing.footer")}</p>
        <p className="mt-2">
          <Link href="/login" className="hover:underline">
            {t("landing.navLogin")}
          </Link>
        </p>
      </footer>
    </div>
  );
}
