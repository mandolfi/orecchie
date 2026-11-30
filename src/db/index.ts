import { Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool as PgPool } from "pg";
import * as schema from "./schema";

/** Postgres in locale (sviluppo e prove): si parla TCP invece del websocket di Neon. */
export function isLocalUrl(url: string) {
  return /@(localhost|127\.0\.0\.1)[:/]/.test(url);
}

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL non impostata");
  if (isLocalUrl(url)) return drizzlePg({ client: new PgPool({ connectionString: url }), schema }) as unknown as ReturnType<typeof neon>;
  return neon(url);
}

function neon(url: string) {
  return drizzleNeon({ client: new NeonPool({ connectionString: url }), schema });
}

export type Db = ReturnType<typeof createDb>;

let instance: Db | undefined;

/** Connessione al database, creata alla prima richiesta. */
export function getDb(): Db {
  instance ??= createDb();
  return instance;
}
