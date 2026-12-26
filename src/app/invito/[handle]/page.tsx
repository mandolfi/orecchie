import { notFound } from "next/navigation";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { HANDLE_RE } from "@/domain/handle";
import { getT } from "@/i18n/server";
import { AcceptInvite } from "./accept-invite";

export async function generateMetadata({ params }: PageProps<"/invito/[handle]">) {
  const { handle } = await params;
  const { t } = await getT();
  const title = t("invite.title", { handle });
  return { title: `${title} · Orecchie`, description: t("invite.text"), openGraph: { title, description: t("invite.text"), type: "website" as const } };
}

/** Pagina aperta da un link d'invito. Non mostra dati di nessuno: solo il @nome scritto nel link. */
export default async function InvitePage({ params }: PageProps<"/invito/[handle]">) {
  const { handle } = await params;
  if (!HANDLE_RE.test(handle)) notFound();
  const { t } = await getT();
  return (
    <main className="flex min-h-screen flex-col px-4 py-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Logo href="/scopri" />
        <LanguageSwitch />
      </div>
      <section className="mx-auto mt-14 w-full max-w-md text-center">
        <p className="text-5xl">📚</p>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">{t("invite.title", { handle })}</h1>
        <p className="mt-3 text-muted">{t("invite.text")}</p>
        <AcceptInvite handle={handle} />
      </section>
    </main>
  );
}
