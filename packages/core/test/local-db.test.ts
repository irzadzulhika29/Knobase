import { expect, test } from "vitest";
import { localDatabaseUrl } from "../src/db/local.ts";

test("database uji hanya boleh dibuat ulang di komputer sendiri", () => {
  expect(localDatabaseUrl("knobase_test", "postgres://a:b@localhost:5433/knobase")).toBe("postgres://a:b@localhost:5433/knobase_test");
  expect(localDatabaseUrl("knobase_test", "postgres://a:b@127.0.0.1:5433/x")).toContain("/knobase_test");
  for (const url of [
    "postgresql://postgres.abc:x@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres",
    "postgres://a:b@localhost.contoh.com/x",
    // pg memakai host dari query, bukan dari bagian depan alamat.
    "postgres://a:b@localhost:5433/x?host=db.contoh.com",
    "postgres://a:b@localhost:5433/x?hostaddr=10.0.0.1",
  ]) {
    expect(() => localDatabaseUrl("knobase_test", url), url).toThrow("LOCAL_DATABASE_URL");
  }
});
