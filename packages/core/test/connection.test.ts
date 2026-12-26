import { expect, test } from "vitest";
import { connectionConfig } from "../src/db/connection.ts";

const supabase = "postgresql://postgres.abc:x@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres";

test("koneksi ke Supabase selalu terenkripsi, dan diverifikasi bila CA diberikan", () => {
  expect(connectionConfig(supabase, {})).toMatchObject({ ssl: { rejectUnauthorized: false } });
  expect(connectionConfig(supabase, { DATABASE_CA_FILE: "package.json" })).toMatchObject({ ssl: { rejectUnauthorized: true, ca: expect.any(String) } });
  expect(connectionConfig("postgres://a:b@localhost:5433/x", {}).ssl).toBeUndefined();
});

test("di Vercel, server Supabase yang tidak bisa diverifikasi ditolak", () => {
  expect(() => connectionConfig(supabase, { VERCEL: "1" })).toThrow("DATABASE_CA_CERT");
  expect(connectionConfig(supabase, { VERCEL: "1", DATABASE_CA_CERT: "baris 1\\nbaris 2" })).toMatchObject({
    ssl: { rejectUnauthorized: true, ca: "baris 1\nbaris 2" },
  });
});
