import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization as organizationPlugin } from "better-auth/plugins";
import { asc, eq, sql } from "drizzle-orm";
import type { Db } from "./db/client.ts";
import * as schema from "./db/schema/index.ts";

/** Mengembalikan workspace pertama milik pengguna, atau membuatnya bila belum ada. */
export async function ensureWorkspace(db: Db, userId: string): Promise<string> {
  return db.transaction(async (tx) => {
    // Dua login bersamaan tidak boleh membuat dua workspace.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}))`);
    const [existing] = await tx
      .select({ id: schema.member.organizationId })
      .from(schema.member)
      .where(eq(schema.member.userId, userId))
      .orderBy(asc(schema.member.createdAt))
      .limit(1);
    if (existing) return existing.id;

    const [user] = await tx.select({ name: schema.user.name }).from(schema.user).where(eq(schema.user.id, userId));
    const id = randomUUID();
    const createdAt = new Date();
    await tx.insert(schema.organization).values({ id, slug: id, name: `Workspace ${user?.name ?? ""}`.trim(), createdAt });
    await tx.insert(schema.member).values({ id: randomUUID(), organizationId: id, userId, role: "owner", createdAt });
    return id;
  });
}

export function createAuth(db: Db, options: { secret: string; baseURL: string }) {
  return betterAuth({
    ...options,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: { enabled: true, minPasswordLength: 10 },
    plugins: [organizationPlugin({ allowUserToCreateOrganization: false })],
    databaseHooks: {
      session: {
        create: {
          before: async (session) => ({
            data: { ...session, activeOrganizationId: await ensureWorkspace(db, session.userId) },
          }),
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
