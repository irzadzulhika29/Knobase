import { readFile } from "node:fs/promises";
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

test("semua tabel tertutup dari API publik Supabase", async () => {
  const open = await pool.query(
    "select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity",
  );
  expect(open.rows.map((r) => r.relname)).toEqual([]);
  const policies = await pool.query("select 1 from pg_policies where schemaname = 'public'");
  expect(policies.rowCount).toBe(0);
});

test("hak bawaan role API publik dicabut, termasuk untuk tabel yang dibuat nanti", async () => {
  const sql = await readFile(new URL("../drizzle/0002_lock_tables.sql", import.meta.url), "utf8");
  const client = await pool.connect();
  try {
    // Role berlaku untuk seluruh server Postgres, jadi semuanya dibatalkan lagi di akhir.
    await client.query("begin");
    await client.query("create role anon; grant usage on schema public to anon; grant all on all tables in schema public to anon");
    await client.query("alter default privileges in schema public grant all on tables to anon");
    await client.query(sql.slice(sql.indexOf("DO $$")));
    await client.query("create table nanti (id int)");
    const { rows } = await client.query(
      "select has_table_privilege('anon', 'message', 'select') as lama, has_table_privilege('anon', 'nanti', 'select') as baru",
    );
    expect(rows[0]).toEqual({ lama: false, baru: false });
  } finally {
    await client.query("rollback");
    client.release();
  }
});
