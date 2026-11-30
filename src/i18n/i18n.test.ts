import { describe, expect, it } from "vitest";
import { it as itDict } from "./messages/it";
import { en } from "./messages/en";
import { de } from "./messages/de";
import { EMOTIONS } from "@/domain/emotions";
import { GENRES } from "@/domain/genres";

function keys(o: object, p = ""): string[] {
  return Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [`${p}${k}`] : keys(v, `${p}${k}.`)));
}

describe("traduzioni", () => {
  it("inglese e tedesco hanno tutte le voci dell'italiano, con gli stessi segnaposto", () => {
    const ref = keys(itDict);
    for (const d of [en, de]) {
      expect(keys(d).sort()).toEqual([...ref].sort());
      for (const k of ref) {
        const get = (o: object) => k.split(".").reduce<unknown>((a, x) => (a as Record<string, unknown>)[x], o) as string;
        expect(get(d).match(/\{\w+\}/g)?.sort(), k).toEqual(get(itDict).match(/\{\w+\}/g)?.sort());
      }
    }
  });
  it("ogni genere ed emozione ha un nome", () => {
    for (const g of GENRES) expect(itDict.genres[g]).toBeTruthy();
    for (const e of EMOTIONS) expect(itDict.emotions[e]).toBeTruthy();
  });
});
