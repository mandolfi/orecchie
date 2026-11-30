import Link from "next/link";
import type { T } from "@/i18n/t";
import { btn } from "./ui";
import { PlusIcon } from "./icons";

export function LibraryHeader({
  active,
  counts,
  t,
}: {
  active: "letto" | "in_lettura" | "da_leggere";
  counts: Record<"letto" | "in_lettura" | "da_leggere", number>;
  t: T;
}) {
  const tabs = [
    { key: "letto", href: "/letti", label: t("nav.read") },
    { key: "in_lettura", href: "/in-lettura", label: t("nav.reading") },
    { key: "da_leggere", href: "/da-leggere", label: t("nav.wishlist") },
  ] as const;
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <nav className="flex min-w-0 max-w-full gap-1 overflow-x-auto">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            className={`whitespace-nowrap rounded-full px-4 py-2 font-display text-lg font-semibold ${
              tab.key === active ? "bg-ink text-paper" : "text-muted hover:text-ink"
            }`}
          >
            {tab.label} <span className="ml-1 text-sm font-normal opacity-70">{counts[tab.key]}</span>
          </Link>
        ))}
      </nav>
      <Link href={`/cerca?come=${active}`} className={btn.small}>
        <PlusIcon width={16} height={16} />
        {t("library.addBook")}
      </Link>
    </div>
  );
}

export function ViewSwitch({ base, view, t, extra }: { base: string; view: "lista" | "muro"; t: T; extra?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <div className="inline-flex rounded-full border border-line bg-card p-1 text-sm">
        <Link href={`${base}?vista=lista`} className={`rounded-full px-4 py-1.5 font-medium ${view === "lista" ? "bg-ink text-paper" : "text-muted"}`}>
          {base === "/letti" ? t("library.ranking") : t("nav.library")}
        </Link>
        <Link href={`${base}?vista=muro`} className={`rounded-full px-4 py-1.5 font-medium ${view === "muro" ? "bg-ink text-paper" : "text-muted"}`}>
          {t("library.wall")}
        </Link>
      </div>
      {extra}
    </div>
  );
}
