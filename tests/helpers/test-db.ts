import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { sql } from "drizzle-orm";
import * as schema from "@/db/schema";

/**
 * Database Postgres in memoria con tutte le migrazioni applicate.
 * Le query girano con un ruolo NON superutente, come in produzione su Neon,
 * così la row-level security è davvero attiva.
 */
export async function createTestDb() {
  const client = new PGlite();
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  await db.execute(sql`create role orecchie_app nologin`);
  await db.execute(sql`grant usage on schema public to orecchie_app`);
  await db.execute(sql`grant select, insert, update, delete on all tables in schema public to orecchie_app`);
  await db.execute(sql`set role orecchie_app`);
  return { db, client };
}

/** Crea un utente (tabella di login, senza RLS). */
export async function createUser(db: Awaited<ReturnType<typeof createTestDb>>["db"], id: string) {
  await db.insert(schema.user).values({ id, name: id, email: `${id}@example.com` });
  return id;
}
