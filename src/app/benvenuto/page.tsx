import { redirect } from "next/navigation";
import { I18nProvider } from "@/i18n/client";
import { asUser } from "@/server/context";
import { Onboarding } from "./onboarding";

export async function generateMetadata() {
  return { title: "Orecchie" };
}

export default async function WelcomePage() {
  const data = await asUser(async ({ profile, locale }) => ({
    done: Boolean(profile.onboardingDoneAt),
    name: profile.displayName.split(" ")[0],
    started: (profile.onboarding?.shown.length ?? 0) > 0,
    languages: profile.readingLanguages.length === 1 && profile.readingLanguages[0] === "it" && locale !== "it" ? [locale, "it"] : profile.readingLanguages,
    locale,
  }));
  if (data.done) redirect("/");
  return (
    <I18nProvider locale={data.locale}>
      <main className="mx-auto min-h-screen max-w-3xl px-4 py-8 sm:py-12">
        <Onboarding name={data.name} initialLanguages={data.languages} startAtQuiz={data.started} />
      </main>
    </I18nProvider>
  );
}
