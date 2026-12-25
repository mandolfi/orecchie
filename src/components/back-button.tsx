"use client";

import { useRouter } from "next/navigation";
import { useT } from "@/i18n/client";
import { canGoBack } from "./nav-history";

/**
 * "← Indietro": torna alla pagina precedente dell'app; se si è arrivati da fuori
 * (link condiviso, app appena aperta) va alla pagina indicata.
 */
export function BackButton({ fallback }: { fallback: string }) {
  const { t } = useT();
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        if (canGoBack()) router.back();
        else router.push(fallback);
      }}
      className="mb-4 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-sm font-medium text-ink-soft hover:border-ink-soft"
    >
      <span aria-hidden>←</span> {t("common.back")}
    </button>
  );
}
