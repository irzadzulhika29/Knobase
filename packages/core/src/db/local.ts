import pg from "pg";
import { migrate } from "./migrate.ts";

const DEFAULT_URL = "postgres://knobase:knobase@localhost:5433/knobase";

/**
 * Alamat database sekali pakai untuk tes, E2E, dan evaluasi. Database itu dihapus lalu dibuat ulang,
 * jadi alamat di luar komputer sendiri ditolak, termasuk Supabase.
 */
export function localDatabaseUrl(name: string, base = process.env.LOCAL_DATABASE_URL || DEFAULT_URL): string {
  const url = new URL(base);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  // Parameter query bisa mengalihkan koneksi ke host lain.
  if (!local || url.search) {
    throw new Error("LOCAL_DATABASE_URL harus menunjuk ke Postgres di localhost, tanpa parameter tambahan.");
  }
  url.pathname = `/${name}`;
  return url.href;
}

export async function recreateLocalDatabase(name: "knobase_test" | "knobase_e2e" | "knobase_eval"): Promise<string> {
  const url = localDatabaseUrl(name);
  const admin = new pg.Client({ connectionString: localDatabaseUrl("postgres") });
  await admin.connect();
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${name}`);
  } finally {
    await admin.end();
  }
  await migrate(url);
  return url;
}
