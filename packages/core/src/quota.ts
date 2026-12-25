import { and, desc, eq, gte, sql } from "drizzle-orm";
import type { Db } from "./db/client.ts";
import { project, usageEvent, usagePeriod } from "./db/schema/index.ts";

export const periodOf = (date: Date) => date.toISOString().slice(0, 7);

/** Memesan kredit dalam satu pernyataan SQL, sehingga permintaan bersamaan tidak bisa melewati batas. */
export async function reserveCredits(
  db: Db,
  workspaceId: string,
  cost: number,
  { limit, now = new Date() }: { limit: number; now?: Date },
): Promise<boolean> {
  const period = periodOf(now);
  await db.insert(usagePeriod).values({ workspaceId, period, creditLimit: limit }).onConflictDoNothing();
  const rows = await db
    .update(usagePeriod)
    .set({ used: sql`${usagePeriod.used} + ${cost}` })
    .where(
      and(
        eq(usagePeriod.workspaceId, workspaceId),
        eq(usagePeriod.period, period),
        sql`${usagePeriod.used} + ${cost} <= ${usagePeriod.creditLimit}`,
      ),
    )
    .returning({ used: usagePeriod.used });
  return rows.length === 1;
}

/** `now` harus waktu yang sama dengan saat memesan, supaya pergantian bulan tidak salah alamat. */
export async function refundCredits(db: Db, workspaceId: string, cost: number, now: Date): Promise<void> {
  await db
    .update(usagePeriod)
    .set({ used: sql`greatest(0, ${usagePeriod.used} - ${cost})` })
    .where(and(eq(usagePeriod.workspaceId, workspaceId), eq(usagePeriod.period, periodOf(now))));
}

export async function getUsage(db: Db, workspaceId: string, { limit, now = new Date() }: { limit: number; now?: Date }) {
  const [row] = await db
    .select({ used: usagePeriod.used, limit: usagePeriod.creditLimit })
    .from(usagePeriod)
    .where(and(eq(usagePeriod.workspaceId, workspaceId), eq(usagePeriod.period, periodOf(now))));
  return row ?? { used: 0, limit };
}

const monthStart = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
export const nextReset = (now = new Date()) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

/** Pemakaian bulan berjalan per project, terbesar dulu. */
export async function usageByProject(db: Db, workspaceId: string, now = new Date()) {
  const credits = sql<number>`sum(${usageEvent.credits})::int`;
  return db
    .select({ projectId: project.id, name: project.name, replies: sql<number>`count(*)::int`, credits })
    .from(usageEvent)
    .innerJoin(project, eq(project.id, usageEvent.projectId))
    .where(and(eq(usageEvent.workspaceId, workspaceId), gte(usageEvent.createdAt, monthStart(now))))
    .groupBy(project.id)
    .orderBy(desc(credits));
}
