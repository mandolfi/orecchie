import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { oAuthProxy, username } from "better-auth/plugins";
import { getDb } from "@/db";
import * as schema from "@/db/schema";
import { withUser } from "@/db/with-user";
import { createProfile } from "@/server/profile";
import { mailConfigured, resetPasswordEmail, sendMail } from "@/server/mailer";
import { HANDLE_RE } from "@/domain/handle";
import { makeT } from "@/i18n/t";
import { fromAcceptLanguage, isLocale } from "@/i18n/locale";
import { PRODUCTION_URL, currentBaseUrl } from "./env";

const isLocal = !process.env.VERCEL_ENV;

function createAuth() {
  return betterAuth({
    baseURL: currentBaseUrl(),
    secret: process.env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
    }),
    // La sessione viene tenuta anche in un cookie firmato per 5 minuti:
    // la maggior parte delle pagine non deve chiederla al database.
    session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
    // Accesso con nome utente (o email) e password, oltre a Google.
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: mailConfigured()
        ? async ({ user, url }, request) => {
            // La lingua della mail: quella scelta nell'app (cookie), altrimenti quella del browser.
            const cookie = /orecchie_lingua=(\w+)/.exec(request?.headers.get("cookie") ?? "")?.[1];
            const t = makeT(isLocale(cookie) ? cookie : fromAcceptLanguage(request?.headers.get("accept-language")));
            await sendMail({
              to: user.email,
              ...resetPasswordEmail(url, {
                subject: t("auth.resetMailSubject"),
                intro: t("auth.resetMailIntro"),
                button: t("auth.resetMailButton"),
                ignore: t("auth.resetMailIgnore"),
              }),
            });
          }
        : undefined,
    },
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID ?? "",
        clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        // Le anteprime passano dal login di produzione (oAuthProxy):
        // su Google basta registrare un solo indirizzo di ritorno.
        redirectURI: isLocal ? undefined : `${PRODUCTION_URL}/api/auth/callback/google`,
        prompt: "select_account",
      },
    },
    trustedOrigins: [PRODUCTION_URL, "https://*-prop-tech7.vercel.app", "http://localhost:3000"],
    databaseHooks: {
      user: {
        create: {
          // Ogni nuovo utente riceve un profilo (nome per gli amici, lingue di lettura).
          after: async (created) => {
            await withUser(getDb(), created.id, (tx) => createProfile(tx, created));
          },
        },
      },
    },
    plugins: [
      username({
        minUsernameLength: 3,
        maxUsernameLength: 24,
        // Il nome utente è anche il @nome per gli amici: minuscole, cifre e _.
        usernameValidator: (u) => HANDLE_RE.test(u),
      }),
      oAuthProxy({ productionURL: PRODUCTION_URL }),
      nextCookies(),
    ],
  });
}

type Auth = ReturnType<typeof createAuth>;
let instance: Auth | undefined;

export function getAuth(): Auth {
  instance ??= createAuth();
  return instance;
}
