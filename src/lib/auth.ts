import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { oAuthProxy } from "better-auth/plugins";
import { getDb } from "@/db";
import * as schema from "@/db/schema";
import { withUser } from "@/db/with-user";
import { createProfile } from "@/server/profile";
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
    plugins: [oAuthProxy({ productionURL: PRODUCTION_URL }), nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;
let instance: Auth | undefined;

export function getAuth(): Auth {
  instance ??= createAuth();
  return instance;
}
