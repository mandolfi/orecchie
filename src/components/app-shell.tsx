"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { authClient } from "@/lib/auth-client";
import { useT } from "@/i18n/client";
import type { MessageKey } from "@/i18n/t";
import { NavHistory } from "./nav-history";
import { CalendarIcon, DuelIcon, GearIcon, HeartIcon, HomeIcon, MenuIcon, PeopleIcon, PlusIcon, ShelfIcon, SparkIcon } from "./icons";

type Item = { href: string; label: MessageKey; icon: (p: { className?: string }) => ReactNode; match: string[] };

const MAIN: Item[] = [
  { href: "/", label: "nav.home", icon: HomeIcon, match: ["/"] },
  { href: "/letti", label: "nav.library", icon: ShelfIcon, match: ["/letti", "/in-lettura", "/da-leggere", "/libro"] },
  { href: "/cerca", label: "nav.search", icon: PlusIcon, match: ["/cerca"] },
  { href: "/consigli", label: "nav.recs", icon: SparkIcon, match: ["/consigli"] },
  { href: "/amici", label: "nav.friends", icon: PeopleIcon, match: ["/amici"] },
];

const MORE: Item[] = [
  { href: "/calendario", label: "nav.calendar", icon: CalendarIcon, match: ["/calendario"] },
  { href: "/sfida", label: "nav.challenge", icon: DuelIcon, match: ["/sfida"] },
  { href: "/gusti", label: "nav.taste", icon: HeartIcon, match: ["/gusti"] },
  { href: "/riepilogo", label: "nav.recap", icon: SparkIcon, match: ["/riepilogo"] },
  { href: "/impostazioni", label: "nav.settings", icon: GearIcon, match: ["/impostazioni"] },
];

function isActive(pathname: string, item: Item) {
  return item.match.some((m) => (m === "/" ? pathname === "/" : pathname === m || pathname.startsWith(`${m}/`)));
}

export function AppShell({ children, userName, avatarUrl }: { children: ReactNode; userName: string; avatarUrl: string | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);

  async function signOut() {
    await authClient.signOut();
    router.push("/login");
  }

  return (
    <div className="min-h-screen">
      <NavHistory />
      <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
            <span aria-hidden className="relative inline-block h-6 w-[18px] rounded-[2px] bg-ink">
              <span className="absolute right-0 top-0 h-[7px] w-[7px] bg-ribbon [clip-path:polygon(0_0,100%_100%,100%_0)]" />
            </span>
            Orecchie
          </Link>
          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {[...MAIN, ...MORE.slice(0, 3)].map((it) => (
              <Link
                key={it.href}
                href={it.href}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${isActive(pathname, it) ? "bg-ink text-paper" : "text-muted hover:text-ink"}`}
              >
                {t(it.label)}
              </Link>
            ))}
          </nav>
          <div className="relative ml-auto" ref={menuRef}>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="flex items-center gap-2 rounded-full border border-line bg-card py-1 pl-1 pr-3 text-sm"
              aria-expanded={open}
              aria-label={t("nav.more")}
            >
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="" className="h-7 w-7 rounded-full" referrerPolicy="no-referrer" />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sunken font-semibold">{userName.slice(0, 1)}</span>
              )}
              <MenuIcon width={16} height={16} />
            </button>
            {open ? (
              <div className="animate-pop absolute right-0 top-11 w-56 overflow-hidden rounded-2xl border border-line bg-card py-1 shadow-lg">
                {MORE.map((it) => (
                  <Link key={it.href} href={it.href} onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-sunken">
                    <it.icon className="text-muted" />
                    {t(it.label)}
                  </Link>
                ))}
                <button type="button" onClick={signOut} className="w-full border-t border-line px-4 py-2.5 text-left text-sm text-muted hover:bg-sunken">
                  {t("nav.signOut")}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <main className="pb-nav mx-auto max-w-6xl px-4 pt-6 sm:px-6">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {MAIN.map((it) => {
            const active = isActive(pathname, it);
            const center = it.href === "/cerca";
            return (
              <Link key={it.href} href={it.href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active ? "text-ink" : "text-muted"}`}>
                {center ? (
                  <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-ribbon text-white shadow-md">
                    <it.icon />
                  </span>
                ) : (
                  <it.icon />
                )}
                {t(it.label)}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
