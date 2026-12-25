import { randomUUID } from "node:crypto";
import { afterAll } from "vitest";
import { createDb } from "../src/db/client.ts";
import { organization } from "../src/db/schema/index.ts";

export function testDb() {
  const { db, pool } = createDb(process.env.TEST_DATABASE_URL!);
  afterAll(() => pool.end());
  const newWorkspace = async () => {
    const id = randomUUID();
    await db.insert(organization).values({ id, name: "Uji", slug: id, createdAt: new Date() });
    return id;
  };
  return { db, pool, newWorkspace };
}
