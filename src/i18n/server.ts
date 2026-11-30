import "server-only";
import { cookies, headers } from "next/headers";
import { fromAcceptLanguage, isLocale, LOCALE_COOKIE, type Locale } from "./locale";
import { makeT } from "./t";

/** Lingua della richiesta: scelta dell'utente (cookie), altrimenti quella del browser. */
export async function requestLocale(): Promise<Locale> {
  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(c)) return c;
  return fromAcceptLanguage((await headers()).get("accept-language"));
}

export async function getT(locale?: Locale) {
  const l = locale ?? (await requestLocale());
  return { t: makeT(l), locale: l };
}

/** Metadati di una pagina: "Kanban · Orecchie" nella lingua della richiesta. */
export async function pageTitle(key: Parameters<ReturnType<typeof makeT>>[0]) {
  const { t } = await getT();
  return { title: `${t(key)} · Orecchie` };
}
