/** Indirizzo di produzione: è quello registrato su Google per il login. */
export const PRODUCTION_URL = process.env.BETTER_AUTH_URL ?? "https://orecchie-jtqy.vercel.app";

/** Indirizzo di questa istanza (produzione, anteprima o locale). */
export function currentBaseUrl(): string {
  if (process.env.VERCEL_ENV === "production") return PRODUCTION_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return process.env.LOCAL_URL ?? "http://localhost:3000";
}
