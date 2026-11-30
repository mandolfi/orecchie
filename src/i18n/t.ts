import type { Locale } from "./locale";
import { it } from "./messages/it";
import { en } from "./messages/en";
import { de } from "./messages/de";

export type Messages = typeof it;
/** Stessa forma del dizionario italiano, con testi qualsiasi. */
export type Dict<T = Messages> = { [K in keyof T]: T[K] extends string ? string : Dict<T[K]> };
type Leaves<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];
export type MessageKey = Leaves<Messages>;
export type Vars = Record<string, string | number>;
export type T = (key: MessageKey, vars?: Vars) => string;

const ALL: Record<Locale, Dict> = { it, en, de };

function lookup(dict: Dict, key: string): string | undefined {
  let cur: unknown = dict;
  for (const part of key.split(".")) cur = (cur as Record<string, unknown> | undefined)?.[part];
  return typeof cur === "string" ? cur : undefined;
}

/** Traduttore per una lingua: "{n} task" + { n: 3 } → "3 task". Se manca una voce, usa l'italiano. */
export function makeT(locale: Locale): T {
  const dict = ALL[locale] ?? it;
  return (key, vars) => {
    const text = lookup(dict, key) ?? lookup(it, key) ?? key;
    return vars ? text.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m)) : text;
  };
}
