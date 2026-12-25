/** Membuat ulang database "knobase_e2e", supaya uji browser tidak menyentuh data pengembangan. */
import pg from "pg";
import { migrate } from "../packages/core/src/db/migrate.ts";
import { loadEnv } from "../packages/core/src/env.ts";

const { DATABASE_URL } = loadEnv();
const admin = new pg.Client({ connectionString: DATABASE_URL });
await admin.connect();
await admin.query("DROP DATABASE IF EXISTS knobase_e2e WITH (FORCE)");
await admin.query("CREATE DATABASE knobase_e2e");
await admin.end();
const url = new URL(DATABASE_URL);
url.pathname = "/knobase_e2e";
await migrate(url.href);
