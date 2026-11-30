import { PageTitle } from "@/components/ui";
import { pageTitle } from "@/i18n/server";
import { asOnboardedUser } from "@/server/context";
import { SettingsForm } from "./settings-form";

export const generateMetadata = () => pageTitle("settings.title");

export default async function SettingsPage() {
  const { t, profile, locale } = await asOnboardedUser(async ({ t, profile, locale }) => ({ t, profile, locale }));
  return (
    <div className="mx-auto max-w-xl">
      <PageTitle>{t("settings.title")}</PageTitle>
      <SettingsForm
        initial={{
          displayName: profile.displayName,
          handle: profile.handle,
          visibility: profile.visibility === "privato" ? "privato" : "amici",
          locale,
          languages: profile.readingLanguages,
        }}
      />
    </div>
  );
}
