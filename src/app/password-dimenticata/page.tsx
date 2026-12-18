import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { getT } from "@/i18n/server";
import { ForgotForm } from "./forgot-form";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: `${t("auth.forgotTitle")} · Orecchie` };
}

export default async function ForgotPage() {
  const { t } = await getT();
  return (
    <main className="flex min-h-screen flex-col px-4 py-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Logo href="/scopri" />
        <LanguageSwitch />
      </div>
      <section className="mx-auto mt-10 w-full max-w-md">
        <h1 className="font-display text-3xl font-semibold tracking-tight">{t("auth.forgotTitle")}</h1>
        <p className="mt-2 text-muted">{t("auth.forgotIntro")}</p>
        <ForgotForm />
      </section>
    </main>
  );
}
