import { randomUUID } from "node:crypto";
import { eq, like } from "drizzle-orm";
import { expect, test } from "vitest";
import { createAuth, ensureWorkspace } from "../src/auth.ts";
import { member, rateLimit } from "../src/db/schema/index.ts";
import { testDb } from "./helpers.ts";

const { db } = testDb();
const auth = createAuth(db, { secret: "rahasia-khusus-tes-minimal-32-karakter", baseURL: "http://localhost:3001" });

test("pendaftaran membuat tepat satu workspace dengan pengguna sebagai owner", async () => {
  const email = `${randomUUID()}@contoh.test`;
  const { user } = await auth.api.signUpEmail({ body: { name: "Sari", email, password: "kata-sandi-uji" } });
  const [a, b] = await Promise.all([ensureWorkspace(db, user.id), ensureWorkspace(db, user.id)]);
  expect(a).toBe(b);
  expect(await db.select().from(member).where(eq(member.userId, user.id))).toMatchObject([{ role: "owner", organizationId: a }]);

  // Akses mengikuti keanggotaan saat ini, bukan yang tercatat waktu masuk.
  await db.delete(member).where(eq(member.userId, user.id));
  expect(await ensureWorkspace(db, user.id)).not.toBe(a);
});

test("percobaan masuk dihitung di database, jadi batasnya berlaku untuk semua salinan server", async () => {
  const ip = "203.0.113.7";
  const options = { secret: "rahasia-khusus-tes-minimal-32-karakter", baseURL: "http://localhost:3001", rateLimit: true };
  const copies = Array.from({ length: 8 }, () => createAuth(db, options));
  const statuses = await Promise.all(
    copies.map(async (copy) => {
      const request = new Request("http://localhost:3001/api/auth/sign-in/email", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3001", "x-forwarded-for": ip },
        body: JSON.stringify({ email: "tidak-ada@contoh.test", password: "salah-salah-salah" }),
      });
      return (await copy.handler(request)).status;
    }),
  );
  // Paling banyak 3 per jendela; bisa melintasi satu pergantian jendela.
  expect(statuses.filter((status) => status !== 429).length).toBeLessThanOrEqual(6);
  expect(await db.select().from(rateLimit).where(like(rateLimit.key, `auth:%${ip}%`))).not.toHaveLength(0);
});

test("alamat pengelolaan organisasi yang tidak dipakai tidak tersedia", async () => {
  for (const path of ["invite-member", "delete", "set-active", "update"]) {
    const response = await auth.handler(new Request(`http://localhost:3001/api/auth/organization/${path}`, { method: "POST", headers: { origin: "http://localhost:3001" } }));
    expect(response.status).toBe(404);
  }
});
