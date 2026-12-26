"use client";

import { useRouter } from "next/navigation";
import { btn } from "@/components/ui";
import { INVITE_COOKIE } from "@/domain/invite";
import { useT } from "@/i18n/client";

export function AcceptInvite({ handle }: { handle: string }) {
  const { t } = useT();
  const router = useRouter();
  // Si ricorda l'invito per 30 giorni: dopo registrazione o accesso, la pagina Amici lo propone.
  const go = (to: string) => {
    document.cookie = `${INVITE_COOKIE}=${handle}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
    router.push(to);
  };
  return (
    <div className="mt-8 grid gap-3">
      <button type="button" className={btn.ribbon} onClick={() => go("/login?modo=registrati")}>
        {t("invite.signUp")}
      </button>
      <button type="button" className={btn.ghost} onClick={() => go("/amici")}>
        {t("invite.haveAccount")}
      </button>
    </div>
  );
}
