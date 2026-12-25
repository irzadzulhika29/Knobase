import { join } from "node:path";
import { migrate as run } from "drizzle-orm/node-postgres/migrator";
import { createDb } from "./client.ts";

export async function migrate(url: string): Promise<void> {
  const { db, pool } = createDb(url, 1);
  try {
    await db.execute("CREATE EXTENSION IF NOT EXISTS vector");
    await run(db, { migrationsFolder: join(import.meta.dirname, "../../drizzle") });
  } finally {
    await pool.end();
  }
}
