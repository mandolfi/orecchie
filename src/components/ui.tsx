import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export const btn = {
  primary:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 font-semibold text-paper transition hover:bg-ink-soft disabled:opacity-50",
  ribbon:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ribbon px-5 font-semibold text-white transition hover:bg-ribbon-strong disabled:opacity-50",
  ghost:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-card px-4 font-medium text-ink-soft transition hover:border-ink-soft disabled:opacity-50",
  small:
    "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-line bg-card px-3 text-sm font-medium text-ink-soft transition hover:border-ink-soft disabled:opacity-50",
};

export function PageTitle({ children, sub, action }: { children: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{children}</h1>
        {sub ? <p className="mt-1 max-w-prose text-muted">{sub}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Section({ title, action, children }: { title: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-card/60 px-5 py-8 text-center text-muted">
      <p>{children}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Tabs({ items, active }: { items: { href: string; label: ReactNode; key: string }[]; active: string }) {
  return (
    <nav className="mb-6 inline-flex rounded-full border border-line bg-card p-1 text-sm">
      {items.map((it) => (
        <Link
          key={it.key}
          href={it.href}
          className={`rounded-full px-4 py-1.5 font-medium ${it.key === active ? "bg-ink text-paper" : "text-muted hover:text-ink"}`}
        >
          {it.label}
        </Link>
      ))}
    </nav>
  );
}

export function Chip({ children, className = "", ...rest }: ComponentProps<"span">) {
  return (
    <span className={`inline-flex items-center rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium text-ink-soft ${className}`} {...rest}>
      {children}
    </span>
  );
}
