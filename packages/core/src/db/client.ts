import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import { connectionConfig } from "./connection.ts";
import * as schema from "./schema/index.ts";

export type Db = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export function createDb(url: string, max = 10): { db: Db; pool: pg.Pool } {
  const pool = new pg.Pool({ ...connectionConfig(url), max });
  // Koneksi idle yang putus tidak boleh menjatuhkan proses.
  pool.on("error", (err) => console.error("[db] koneksi idle terputus:", err.message));
  return { db: drizzle(pool, { schema }), pool };
}
