import "server-only";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { withUser, type UserTx } from "@/db/with-user";
import { todayIn, type IsoDate } from "@/domain/dates";
import { requireUser } from "@/lib/session";
import { isLocale, type Locale } from "@/i18n/locale";
import { requestLocale } from "@/i18n/server";
import { makeT, type T } from "@/i18n/t";
import { createProfile, type Profile } from "./profile";
import { getProfile } from "./repo";

export interface UserContext {
  tx: UserTx;
  userId: string;
  profile: Profile;
  today: IsoDate;
  now: Date;
  locale: Locale;
  t: T;
}

/** Esegue `fn` per l'utente collegato, dentro withUser (RLS attiva). */
export async function asUser<R>(fn: (ctx: UserContext) => Promise<R>): Promise<R> {
  const user = await requireUser();
  const fallbackLocale = await requestLocale();
  return withUser(getDb(), user.id, async (tx) => {
    const profile = (await getProfile(tx, user.id)) ?? (await createProfile(tx, user));
    const locale = isLocale(profile.locale) ? profile.locale : fallbackLocale;
    const now = new Date();
    return fn({ tx, userId: user.id, profile, today: todayIn(undefined, now), now, locale, t: makeT(locale) });
  });
}

/** Come asUser, ma manda al quiz iniziale chi non l'ha ancora fatto. */
export async function asOnboardedUser<R>(fn: (ctx: UserContext) => Promise<R>): Promise<R> {
  let needsOnboarding = false;
  const result = await asUser(async (ctx) => {
    if (!ctx.profile.onboardingDoneAt) {
      needsOnboarding = true;
      return null as R;
    }
    return fn(ctx);
  });
  if (needsOnboarding) redirect("/benvenuto");
  return result;
}
