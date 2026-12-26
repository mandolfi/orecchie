"use client";

import { useState } from "react";
import { btn } from "@/components/ui";
import { useT } from "@/i18n/client";

/** Condivide l'immagine del riepilogo (WhatsApp, storie…); dove non si può, la scarica. */
export function ShareRecap({ year }: { year: string }) {
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const url = `/api/riepilogo?anno=${year}`;

  async function share() {
    setBusy(true);
    setError(false);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      const file = new File([await res.blob()], `orecchie-${year}.png`, { type: "image/png" });
      // Alcuni browser rifiutano la condivisione dopo l'attesa del download: in quel caso si scarica.
      const shared = navigator.canShare?.({ files: [file] })
        ? await navigator.share({ files: [file] }).then(
            () => true,
            (e: Error) => e.name === "AbortError",
          )
        : false;
      if (!shared) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        a.click();
        URL.revokeObjectURL(a.href);
      }
    } catch {
      setError(true);
    }
    setBusy(false);
  }

  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <button type="button" className={btn.ribbon} disabled={busy} onClick={share}>
        {busy ? t("recap.preparing") : t("recap.share")}
      </button>
      <a href={url} download={`orecchie-${year}.png`} className="text-sm font-medium text-muted underline">
        {t("recap.download")}
      </a>
      {error ? <p className="text-sm text-ribbon">{t("common.error")}</p> : null}
    </div>
  );
}
