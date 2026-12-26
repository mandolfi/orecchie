"use client";

import { useTransition } from "react";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";

export function DismissSuggestion({ id }: { id: string }) {
  const { t } = useT();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} className="mt-2 self-start text-sm text-muted hover:text-ink" onClick={() => start(async () => void (await actions.dismissSuggestion(id)))}>
      {t("recs.dismiss")}
    </button>
  );
}
