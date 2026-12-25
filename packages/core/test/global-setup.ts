import pg from "pg";
import { migrate } from "../src/db/migrate.ts";

const ADMIN_URL = process.env.TEST_ADMIN_DATABASE_URL ?? "postgres://knobase:knobase@localhost:5433/knobase";

/** Database terpisah, dibuat ulang setiap kali tes dijalankan; data pengembangan tidak tersentuh. */
export default async function setup() {
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query("DROP DATABASE IF EXISTS knobase_test WITH (FORCE)");
  await admin.query("CREATE DATABASE knobase_test");
  await admin.end();

  const url = new URL(ADMIN_URL);
  url.pathname = "/knobase_test";
  process.env.TEST_DATABASE_URL = url.href;
  await migrate(url.href);
}
