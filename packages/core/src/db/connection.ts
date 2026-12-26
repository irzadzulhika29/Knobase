import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { PoolConfig } from "pg";
import { repoRoot } from "../env.ts";

/**
 * pg tidak memakai TLS bila tidak diminta, dan Supabase menerima koneksi tanpa TLS.
 * Sertifikat Supabase ditandatangani CA sendiri, jadi server hanya bisa diverifikasi bila CA-nya diberikan.
 */
export function connectionConfig(url: string, env: Record<string, string | undefined> = process.env): PoolConfig {
  const { hostname, searchParams } = new URL(url);
  if (!/\.supabase\.(com|co)$/.test(hostname)) return { connectionString: url };
  // Parameter ini akan menimpa pengaturan di bawah.
  if (searchParams.has("sslmode")) return { connectionString: url };
  // Isi sertifikat bisa ditempel langsung, karena di Vercel filenya tidak ikut terbawa.
  const ca =
    env.DATABASE_CA_CERT?.replaceAll("\\n", "\n") ||
    (env.DATABASE_CA_FILE ? readFileSync(resolve(repoRoot(), env.DATABASE_CA_FILE), "utf8") : undefined);
  if (!ca && env.VERCEL) {
    throw new Error("DATABASE_CA_CERT wajib di Vercel. Isi dengan sertifikat dari Supabase: Database Settings > SSL Configuration.");
  }
  return { connectionString: url, ssl: { ca, rejectUnauthorized: Boolean(ca) } };
}
