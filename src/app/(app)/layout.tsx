import { AppShell } from "@/components/app-shell";
import { I18nProvider } from "@/i18n/client";
import { asOnboardedUser } from "@/server/context";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { name, avatar, locale } = await asOnboardedUser(async ({ profile, locale }) => ({
    name: profile.displayName,
    avatar: profile.avatarUrl,
    locale,
  }));
  return (
    <I18nProvider locale={locale}>
      <AppShell userName={name} avatarUrl={avatar}>
        {children}
      </AppShell>
    </I18nProvider>
  );
}
