import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema";

// Qualsiasi database Drizzle Postgres (Neon in produzione, PGlite nei test).
type AnyDb = PgDatabase<PgQueryResultHKT, typeof schema>;
export type UserTx = Parameters<Parameters<AnyDb["transaction"]>[0]>[0];

/**
 * Esegue `fn` in una transazione in cui il database vede solo i dati di `userId`.
 * La row-level security (drizzle/0001_rls.sql) filtra ogni lettura e rifiuta
 * ogni scrittura con un user_id diverso, anche se una query dimentica il filtro.
 */
export async function withUser<T>(db: AnyDb, userId: string, fn: (tx: UserTx) => Promise<T>): Promise<T> {
  if (!userId) throw new Error("withUser: utente mancante");
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`);
    return fn(tx);
  });
}
