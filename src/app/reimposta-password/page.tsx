import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { getT } from "@/i18n/server";
import { ResetForm } from "./reset-form";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: `${t("auth.resetTitle")} · Orecchie` };
}

export default async function ResetPage({ searchParams }: PageProps<"/reimposta-password">) {
  const sp = await searchParams;
  const { t } = await getT();
  const token = typeof sp.token === "string" && !sp.error ? sp.token : null;
  return (
    <main className="flex min-h-screen flex-col px-4 py-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Logo href="/scopri" />
        <LanguageSwitch />
      </div>
      <section className="mx-auto mt-10 w-full max-w-md">
        <h1 className="font-display text-3xl font-semibold tracking-tight">{t("auth.resetTitle")}</h1>
        <ResetForm token={token} />
      </section>
    </main>
  );
}
