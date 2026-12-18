import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { getT } from "@/i18n/server";
import { mailConfigured } from "@/server/mailer";
import { AuthForm } from "./auth-form";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: `${t("login.title")} · Orecchie` };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const { t } = await getT();
  return (
    <main className="flex min-h-screen flex-col px-4 py-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Logo href="/scopri" />
        <LanguageSwitch />
      </div>
      <section className="mx-auto mt-10 w-full max-w-md">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Orecchie</h1>
        <p className="mt-2 text-muted">{t("common.tagline")}</p>
        <AuthForm initialMode={sp.modo === "registrati" ? "signup" : "signin"} canReset={mailConfigured()} />
        <p className="mt-8 text-center text-xs text-muted">{t("auth.terms")}</p>
      </section>
    </main>
  );
}
