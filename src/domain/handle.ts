/** Nome pubblico ("handle") a partire dal nome o dall'email: minuscole, cifre e trattini bassi. */
export function baseHandle(name: string, email: string): string {
  const pick = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 20);
  const fromName = pick(name.split(" ")[0] ?? "");
  const fromEmail = pick(email.split("@")[0] ?? "");
  const h = fromName.length >= 3 ? fromName : fromEmail.length >= 3 ? fromEmail : "lettore";
  return h;
}

export const HANDLE_RE = /^[a-z0-9_]{3,24}$/;

/** Primo handle libero: "marco", poi "marco2", "marco3"… */
export function freeHandle(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}${i}`)) return `${base}${i}`;
}
