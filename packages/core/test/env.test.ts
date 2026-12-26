import { expect, test } from "vitest";
import { databaseUrl, parseEnv } from "../src/env.ts";

const minimal = { DATABASE_URL: "postgres://a:b@localhost:5433/x", BETTER_AUTH_SECRET: "x".repeat(32) };

test("tanpa key apa pun tetap sah, dan nilai kosong dianggap belum diisi", () => {
  expect(parseEnv({ ...minimal, PINECONE_API_KEY: "", SUPABASE_URL: "" })).toMatchObject({ PINECONE_API_KEY: undefined, RERANK: "off" });
});

test("konfigurasi yang terisi separuh menyebut variabel yang kurang tanpa membocorkan isinya", () => {
  const pinecone = () => parseEnv({ ...minimal, PINECONE_API_KEY: "rahasia-p", CLOUDFLARE_API_TOKEN: "rahasia-c" });
  expect(pinecone).toThrow("CLOUDFLARE_ACCOUNT_ID");
  expect(pinecone).not.toThrow(/rahasia/);
  expect(() => parseEnv({ ...minimal, SUPABASE_URL: "https://a.supabase.co" })).toThrow("SUPABASE_SECRET_KEY");
});

test("transaction pooler Supabase ditolak dengan petunjuk", () => {
  const url = "postgresql://postgres.abc:x@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres";
  expect(() => parseEnv({ ...minimal, DATABASE_URL: url })).toThrow("5432");
});

test("migrasi hanya butuh DATABASE_URL, walau key layanan lain baru terisi sebagian", () => {
  expect(databaseUrl({ ...minimal, PINECONE_API_KEY: "x" })).toBe(minimal.DATABASE_URL);
  expect(() => databaseUrl({})).toThrow("DATABASE_URL");
});

const vercel = { VERCEL: "1", VERCEL_PROJECT_PRODUCTION_URL: "knobase.vercel.app", SUPABASE_URL: "https://a.supabase.co", SUPABASE_SECRET_KEY: "x" };

test("di Vercel, isi .env dari komputer langsung cocok dipakai", () => {
  const url = (port: number) => `postgresql://postgres.abc:x@aws-1-ap-southeast-1.pooler.supabase.com:${port}/postgres`;
  const local = { ...minimal, BETTER_AUTH_URL: "http://localhost:3001", API_URL: "http://localhost:4000", DATABASE_URL: url(5432) };
  expect(parseEnv({ ...local, ...vercel })).toMatchObject({
    JOBS: "inline",
    TRUST_PROXY: true,
    BETTER_AUTH_URL: "https://knobase.vercel.app",
    API_URL: "https://knobase.vercel.app",
    DATABASE_URL: url(6543),
  });
  expect(parseEnv({ ...local, ...vercel, BETTER_AUTH_URL: "https://knobase.contoh" })).toMatchObject({ BETTER_AUTH_URL: "https://knobase.contoh" });
  expect(parseEnv(local)).toMatchObject({ JOBS: "worker", TRUST_PROXY: false, BETTER_AUTH_URL: local.BETTER_AUTH_URL, DATABASE_URL: url(5432) });
});

test("Vercel tanpa Supabase Storage ditolak, karena file di sana tidak bertahan", () => {
  expect(() => parseEnv({ ...minimal, ...vercel, SUPABASE_URL: "", SUPABASE_SECRET_KEY: "" })).toThrow("SUPABASE_URL");
});
