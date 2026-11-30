export type IsoDate = string;

export const DEFAULT_TIMEZONE = "Europe/Rome";

/** Data di oggi (AAAA-MM-GG) in un fuso orario. */
export function todayIn(timezone: string = DEFAULT_TIMEZONE, now: Date = new Date()): IsoDate {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function isValidIso(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** "12 marzo 2026" nella lingua dell'utente. */
export function formatLong(iso: IsoDate, locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

/** Nome del mese ("marzo") nella lingua dell'utente. month: 1–12. */
export function monthName(month: number, locale: string, style: "long" | "short" = "long"): string {
  return new Intl.DateTimeFormat(locale, { month: style, timeZone: "UTC" }).format(new Date(Date.UTC(2000, month - 1, 1)));
}

/** Raggruppa per anno e mese (1–12) gli elementi con una data; gli altri finiscono in `undated`. */
export function groupByMonth<T>(items: readonly T[], dateOf: (x: T) => IsoDate | null) {
  const years = new Map<number, Map<number, T[]>>();
  const undated: T[] = [];
  for (const it of items) {
    const d = dateOf(it);
    if (!d) {
      undated.push(it);
      continue;
    }
    const y = Number(d.slice(0, 4));
    const m = Number(d.slice(5, 7));
    const months = years.get(y) ?? new Map<number, T[]>();
    months.set(m, [...(months.get(m) ?? []), it]);
    years.set(y, months);
  }
  return { years, undated };
}
