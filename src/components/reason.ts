import type { PredictionReason } from "@/db/schema";
import type { T } from "@/i18n/t";

/** Perché il sistema prevede quel voto, in parole. */
export function reasonText(r: PredictionReason | null, t: T): string {
  if (!r) return "";
  const genre = r.genre ? t(`genres.${r.genre}` as never) : "";
  switch (r.kind) {
    case "autore":
      return r.count === 1 ? t("reason.autore1", { author: r.author ?? "" }) : t("reason.autore", { author: r.author ?? "", count: r.count ?? 0 });
    case "genere":
      return r.count === 1 ? t("reason.genere1", { genre }) : t("reason.genere", { genre, count: r.count ?? 0 });
    case "quiz":
      return (r.count ?? 1) > 0 ? t("reason.quiz", { genre }) : r.count === 0 ? t("reason.quizZero", { genre }) : t("reason.quizNo", { genre });
    case "media":
      return t("reason.media", { count: r.count ?? 0 });
    default:
      return t("reason.nuovo");
  }
}
