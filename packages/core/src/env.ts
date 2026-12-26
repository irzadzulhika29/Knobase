import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { z } from "zod";

const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().optional());

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url().default("http://localhost:3001"),
  API_URL: z.url().default("http://localhost:4000"),
  API_PORT: z.coerce.number().int().default(4000),
  STORAGE_DIR: z.string().default("storage"),
  /** worker: diproses `npm run worker`. inline: dikerjakan server web setelah membalas, untuk Vercel. */
  JOBS: z.enum(["worker", "inline"]).default("worker"),
  /** Kunci untuk /api/cron. Vercel mengirimnya sendiri bila variabel ini terisi. */
  CRON_SECRET: optional,
  /** auto: provider asli dipakai bila key-nya ada. fake: selalu simulasi. */
  AI_MODE: z.enum(["auto", "fake"]).default("auto"),
  ANTHROPIC_API_KEY: optional,
  OPENAI_API_KEY: optional,
  GOOGLE_GENERATIVE_AI_API_KEY: optional,
  /** Satu key untuk banyak model. Dipakai untuk model yang key langsungnya kosong. */
  SUMOPOD_API_KEY: optional,
  SUMOPOD_BASE_URL: z.preprocess((v) => (v === "" ? undefined : v), z.url().default("https://ai.sumopod.com/v1")),
  PINECONE_API_KEY: optional,
  PINECONE_INDEX: z.string().default("knobase"),
  CLOUDFLARE_ACCOUNT_ID: optional,
  CLOUDFLARE_API_TOKEN: optional,
  /** Pengurutan ulang di Pinecone. Paket gratisnya hanya 500 pertanyaan per bulan. */
  RERANK: z.enum(["on", "off"]).default("off"),
  SUPABASE_URL: z.preprocess((v) => (v === "" ? undefined : v), z.url().optional()),
  SUPABASE_SECRET_KEY: optional,
  /** Pengirim email verifikasi dan atur ulang kata sandi. Tanpa ini, keduanya mati. */
  RESEND_API_KEY: optional,
  /** Contoh: Knobase <halo@domainmu.com>. Domainnya harus sudah diverifikasi di Resend. */
  EMAIL_FROM: optional,
  RESEND_BASE_URL: z.preprocess((v) => (v === "" ? undefined : v), z.url().default("https://api.resend.com")),
  MONTHLY_CREDITS: z.coerce.number().int().positive().default(500),
  /** Percayai X-Forwarded-For. Nyalakan hanya di belakang reverse proxy sendiri. */
  TRUST_PROXY: z.stringbool().default(false),
});

export type Env = z.infer<typeof schema>;

/** Naik dari cwd sampai menemukan akar monorepo, supaya semua app memakai folder yang sama. */
export function repoRoot(from = process.cwd()): string {
  let dir = from;
  while (true) {
    const pkg = join(dir, "package.json");
    if (existsSync(pkg) && "workspaces" in JSON.parse(readFileSync(pkg, "utf8"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return from;
    dir = parent;
  }
}

/** Layanan yang hanya berguna bila semua variabelnya terisi. */
const GROUPS: (keyof Env)[][] = [
  ["PINECONE_API_KEY", "CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"],
  ["SUPABASE_URL", "SUPABASE_SECRET_KEY"],
  ["RESEND_API_KEY", "EMAIL_FROM"],
];

/** Dipakai migrasi juga, yang tidak perlu menunggu key layanan lain terisi. */
export function databaseUrl(source: Record<string, string | undefined>): string {
  const url = source.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL di .env belum diisi. Jalankan "npm run setup".');
  if (!source.VERCEL && /pooler\.supabase\.com:6543\b/.test(url)) {
    throw new Error("DATABASE_URL memakai transaction pooler. Pakai Session pooler Supabase, port 5432.");
  }
  return url;
}

type Source = Record<string, string | undefined>;

/** Menyesuaikan isi .env dari komputer sendiri, supaya bisa ditempel utuh di Vercel. */
function forVercel(source: Source): Source {
  if (!source.VERCEL) return source;
  if (!source.SUPABASE_URL) throw new Error("SUPABASE_URL dan SUPABASE_SECRET_KEY wajib di Vercel, karena file di sana tidak bertahan.");
  const site = `https://${source.VERCEL_PROJECT_PRODUCTION_URL}`;
  const address = (value?: string) => (value && !/\/\/(localhost|127\.0\.0\.1)\b/.test(value) ? value : site);
  return {
    ...source,
    JOBS: source.JOBS || "inline",
    TRUST_PROXY: source.TRUST_PROXY || "true",
    BETTER_AUTH_URL: address(source.BETTER_AUTH_URL),
    API_URL: address(source.API_URL),
    // Fungsi yang berumur pendek membuka banyak koneksi. Session pooler hanya menampung 15.
    DATABASE_URL: source.DATABASE_URL?.replace(/(pooler\.supabase\.com):5432\b/, "$1:6543"),
  };
}

/** Pesan galatnya hanya menyebut nama variabel, tidak pernah isinya. */
export function parseEnv(raw: Source): Env {
  const source = forVercel(raw);
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const names = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Konfigurasi .env belum lengkap atau salah: ${names}. Jalankan "npm run setup".`);
  }
  const env = parsed.data;
  for (const group of env.AI_MODE === "fake" ? GROUPS.slice(1) : GROUPS) {
    const missing = group.filter((name) => !env[name]);
    if (missing.length && missing.length < group.length) {
      const filled = group.filter((name) => env[name]);
      throw new Error(`Konfigurasi .env belum lengkap: ${missing.join(", ")} harus diisi karena ${filled.join(", ")} sudah diisi.`);
    }
  }
  databaseUrl(source);
  return env;
}

let cached: Env | undefined;

export function loadEnv(): Env {
  if (cached) return cached;
  const env = parseEnv(process.env);
  if (!isAbsolute(env.STORAGE_DIR)) env.STORAGE_DIR = resolve(repoRoot(), env.STORAGE_DIR);
  return (cached = env);
}
