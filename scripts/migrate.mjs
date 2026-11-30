// Applica le migrazioni del database. Gira a ogni build su Vercel.
const url = process.env.DATABASE_URL;
if (!url) {
  console.log("DATABASE_URL non impostata: migrazioni saltate.");
  process.exit(0);
}

if (/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
  // Postgres in locale.
  const { Pool } = await import("pg");
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const { migrate } = await import("drizzle-orm/node-postgres/migrator");
  const pool = new Pool({ connectionString: url });
  await migrate(drizzle({ client: pool }), { migrationsFolder: "./drizzle" });
  await pool.end();
} else {
  const { Pool } = await import("@neondatabase/serverless");
  const { drizzle } = await import("drizzle-orm/neon-serverless");
  const { migrate } = await import("drizzle-orm/neon-serverless/migrator");
  const pool = new Pool({ connectionString: url });
  await migrate(drizzle({ client: pool }), { migrationsFolder: "./drizzle" });
  await pool.end();
}
console.log("Migrazioni applicate.");
