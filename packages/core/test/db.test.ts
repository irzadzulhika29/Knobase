import { expect, test } from "vitest";
import { migrate } from "../src/db/migrate.ts";
import { testDb } from "./helpers.ts";

const { pool } = testDb();

test("migrasi memasang pgvector dan tabel inti", async () => {
  const ext = await pool.query("select 1 from pg_extension where extname = 'vector'");
  expect(ext.rowCount).toBe(1);
  const tables = await pool.query("select tablename from pg_tables where schemaname = 'public'");
  expect(tables.rows.map((r) => r.tablename)).toEqual(expect.arrayContaining(["project", "persona", "chunk", "user"]));
});

test("migrasi aman dijalankan dua kali", async () => {
  await expect(migrate(process.env.TEST_DATABASE_URL!)).resolves.toBeUndefined();
});
