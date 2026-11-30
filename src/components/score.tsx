/** Voto da 1 a 10 in un bollino colorato: rosso → oro → verde. */
export function scoreColor(v: number): string {
  if (v >= 8) return "bg-moss text-white";
  if (v >= 6) return "bg-gold text-white";
  if (v >= 4) return "bg-[#C9762E] text-white";
  return "bg-ribbon text-white";
}

export function ScoreBadge({ value, size = "md", title }: { value: number | null; size?: "sm" | "md" | "lg"; title?: string }) {
  if (value == null) return null;
  const s = size === "lg" ? "h-14 w-14 text-2xl" : size === "sm" ? "h-7 w-7 text-xs" : "h-10 w-10 text-base";
  const text = Number.isInteger(value) ? String(value) : value.toFixed(1);
  return (
    <span title={title} className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold tabular-nums ${s} ${scoreColor(value)}`}>
      {text}
    </span>
  );
}
