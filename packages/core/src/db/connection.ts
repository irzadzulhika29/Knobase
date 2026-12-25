import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { PoolConfig } from "pg";
import { repoRoot } from "../env.ts";

/**
 * pg tidak memakai TLS bila tidak diminta, dan Supabase menerima koneksi tanpa TLS.
 * Sertifikat Supabase ditandatangani CA sendiri, jadi server hanya bisa diverifikasi bila CA-nya diberikan.
 */
export function connectionConfig(url: string, caFile = process.env.DATABASE_CA_FILE): PoolConfig {
  const { hostname, searchParams } = new URL(url);
  if (!/\.supabase\.(com|co)$/.test(hostname)) return { connectionString: url };
  // Parameter ini akan menimpa pengaturan di bawah.
  if (searchParams.has("sslmode")) return { connectionString: url };
  const ca = caFile ? readFileSync(resolve(repoRoot(), caFile), "utf8") : undefined;
  return { connectionString: url, ssl: { ca, rejectUnauthorized: Boolean(ca) } };
}
