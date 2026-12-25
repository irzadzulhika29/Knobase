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
  /** auto: provider asli dipakai bila key-nya ada. fake: selalu simulasi. */
  AI_MODE: z.enum(["auto", "fake"]).default("auto"),
  ANTHROPIC_API_KEY: optional,
  OPENAI_API_KEY: optional,
  GOOGLE_GENERATIVE_AI_API_KEY: optional,
  VOYAGE_API_KEY: optional,
  VOYAGE_BASE_URL: z.url().default("https://ai.mongodb.com/v1"),
  MONTHLY_CREDITS: z.coerce.number().int().positive().default(500),
  /** Percayai X-Forwarded-For. Nyalakan hanya di belakang reverse proxy sendiri. */
  TRUST_PROXY: z.stringbool().default(false),
});

export type Env = z.infer<typeof schema>;

/** Naik dari cwd sampai menemukan akar monorepo, supaya semua app memakai folder yang sama. */
function repoRoot(from = process.cwd()): string {
  let dir = from;
  while (true) {
    const pkg = join(dir, "package.json");
    if (existsSync(pkg) && "workspaces" in JSON.parse(readFileSync(pkg, "utf8"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return from;
    dir = parent;
  }
}

let cached: Env | undefined;

export function loadEnv(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const names = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Konfigurasi .env belum lengkap atau salah: ${names}. Jalankan "npm run setup".`);
  }
  const env = parsed.data;
  if (!isAbsolute(env.STORAGE_DIR)) env.STORAGE_DIR = resolve(repoRoot(), env.STORAGE_DIR);
  return (cached = env);
}
