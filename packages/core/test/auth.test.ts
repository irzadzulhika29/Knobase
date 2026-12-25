import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { createAuth, ensureWorkspace } from "../src/auth.ts";
import { member, session } from "../src/db/schema/index.ts";
import { testDb } from "./helpers.ts";

const { db } = testDb();
const auth = createAuth(db, { secret: "rahasia-khusus-tes-minimal-32-karakter", baseURL: "http://localhost:3001" });

test("pendaftaran membuat tepat satu workspace dengan pengguna sebagai owner", async () => {
  const email = `${randomUUID()}@contoh.test`;
  const { user } = await auth.api.signUpEmail({ body: { name: "Sari", email, password: "kata-sandi-uji" } });
  const memberships = await db.select().from(member).where(eq(member.userId, user.id));
  expect(memberships).toHaveLength(1);
  expect(memberships[0]!.role).toBe("owner");

  const [s] = await db.select().from(session).where(eq(session.userId, user.id));
  expect(s!.activeOrganizationId).toBe(memberships[0]!.organizationId);

  await auth.api.signInEmail({ body: { email, password: "kata-sandi-uji" } });
  await Promise.all([ensureWorkspace(db, user.id), ensureWorkspace(db, user.id)]);
  expect(await db.select().from(member).where(eq(member.userId, user.id))).toHaveLength(1);
});
