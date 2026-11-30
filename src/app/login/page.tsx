import { getT } from "@/i18n/server";
import { LoginButton } from "./login-button";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: `${t("login.title")} · Orecchie` };
}

const SPINES = ["#B23A2B", "#1F5F7A", "#C08A1E", "#3F6E5A", "#4B3A8C", "#7A1F2B", "#2F4F6F", "#B4466B", "#5B4636", "#D0702A"];

export default async function LoginPage() {
  const { t } = await getT();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div aria-hidden className="mb-8 flex items-end gap-1">
        {SPINES.map((c, i) => (
          <span key={c} className="block w-4 rounded-t-[2px]" style={{ background: c, height: `${56 + ((i * 37) % 40)}px`, transform: i === 6 ? "rotate(8deg) translateX(3px)" : undefined }} />
        ))}
      </div>
      <section className="w-full max-w-sm text-center">
        <h1 className="font-display text-5xl font-semibold tracking-tight">Orecchie</h1>
        <p className="mt-3 text-lg text-muted">{t("common.tagline")}</p>
        <ul className="mt-6 space-y-2 text-left text-ink-soft">
          <li>📖 {t("login.pitch1")}</li>
          <li>🖼️ {t("login.pitch2")}</li>
          <li>🤖 {t("login.pitch3")}</li>
        </ul>
        <LoginButton />
      </section>
    </main>
  );
}
