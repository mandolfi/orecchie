"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { btn } from "@/components/ui";
import { useT } from "@/i18n/client";
import * as actions from "@/server/actions";

export function RefreshPortrait() {
  const { t } = useT();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => void (await actions.refreshTaste()))}
      className="mt-4 text-sm underline underline-offset-2 opacity-70 hover:opacity-100"
    >
      {pending ? t("common.loading") : t("taste.refresh")}
    </button>
  );
}

export function RedoQuiz() {
  const { t } = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={`${btn.small} mt-4`}
      onClick={() =>
        start(async () => {
          const r = await actions.restartQuiz();
          if (r.ok) router.push("/benvenuto");
        })
      }
    >
      {t("taste.redoQuiz")}
    </button>
  );
}
