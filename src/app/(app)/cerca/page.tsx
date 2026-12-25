import { PageTitle } from "@/components/ui";
import { pageTitle } from "@/i18n/server";
import { asOnboardedUser } from "@/server/context";
import { BulkAdd } from "./bulk-add";
import { SearchView } from "./search-view";

export const generateMetadata = () => pageTitle("search.title");

export default async function SearchPage({ searchParams }: PageProps<"/cerca">) {
  const sp = await searchParams;
  const come = sp.come === "letto" || sp.come === "in_lettura" ? sp.come : "da_leggere";
  const { t, langs } = await asOnboardedUser(async ({ t, profile }) => ({ t, langs: profile.readingLanguages }));
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle>{t("search.title")}</PageTitle>
      <SearchView defaultStatus={come} initialQuery={typeof sp.q === "string" ? sp.q : ""} firstLanguage={langs[0] ?? "it"} />
      <BulkAdd />
    </div>
  );
}
