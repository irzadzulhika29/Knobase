import { lt, sql } from "drizzle-orm";
import type { Db } from "./db/client.ts";
import { rateLimit } from "./db/schema/index.ts";

/** Jendela tetap di Postgres, sehingga batasnya berlaku untuk semua proses API. */
export async function hitRateLimit(
  db: Db,
  key: string,
  { limit, windowSec, now = new Date() }: { limit: number; windowSec: number; now?: Date },
): Promise<{ ok: boolean; retryAfter: number }> {
  const windowMs = windowSec * 1000;
  const windowStart = new Date(Math.floor(now.getTime() / windowMs) * windowMs);
  const [row] = await db
    .insert(rateLimit)
    .values({ key, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimit.key, rateLimit.windowStart],
      set: { count: sql`${rateLimit.count} + 1` },
    })
    .returning({ count: rateLimit.count });
  return {
    ok: row!.count <= limit,
    retryAfter: Math.max(1, Math.ceil((windowStart.getTime() + windowMs - now.getTime()) / 1000)),
  };
}

export async function clearOldRateLimits(db: Db, now = new Date()): Promise<void> {
  await db.delete(rateLimit).where(lt(rateLimit.windowStart, new Date(now.getTime() - 2 * 86_400_000)));
}
