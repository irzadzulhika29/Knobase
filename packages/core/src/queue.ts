import { sql } from "drizzle-orm";
import { fromDrizzle, type Job, type JobWithMetadata, PgBoss } from "pg-boss";
import { connectionConfig } from "./db/connection.ts";
import type { CleanupQueue, CleanupTarget, IngestQueue } from "./documents.ts";

const INGEST = "ingest";
const CLEANUP = "cleanup";

export async function createQueue(url: string, { worker = false } = {}) {
  // Hanya worker yang menjalankan pemeliharaan; proses lain cukup mengirim job.
  const boss = new PgBoss({ ...connectionConfig(url), supervise: worker, schedule: worker, max: worker ? 2 : 1 });
  boss.on("error", (error) => console.error("[queue]", error.message));
  await boss.start();
  await boss.createQueue(INGEST, { policy: "short", retryLimit: 3, retryDelay: 5, retryBackoff: true, expireInSeconds: 600 });
  // Dicoba selama beberapa jam, supaya gangguan panjang di layanan luar tidak meninggalkan data pelanggan.
  await boss.createQueue(CLEANUP, { retryLimit: 12, retryDelay: 5, retryBackoff: true, retryDelayMax: 3600, expireInSeconds: 300 });

  return {
    async enqueue(documentId: string) {
      // Kebijakan "short" dengan singletonKey: paling banyak satu job menunggu per file.
      await boss.send(INGEST, { documentId }, { singletonKey: documentId });
    },
    async work(handler: (documentId: string, lastAttempt: boolean) => Promise<void>) {
      await boss.work(
        INGEST,
        { includeMetadata: true, batchSize: 1, localConcurrency: 2, pollingIntervalSeconds: 1 },
        async ([job]: JobWithMetadata<{ documentId: string }>[]) => handler(job!.data.documentId, job!.retryCount >= job!.retryLimit),
      );
    },
    async cleanup(target, tx) {
      await boss.send(CLEANUP, target, { db: fromDrizzle(tx, sql) });
    },
    async workCleanup(handler: (target: CleanupTarget) => Promise<void>) {
      await boss.work(CLEANUP, { batchSize: 1, pollingIntervalSeconds: 2 }, async ([job]: Job<CleanupTarget>[]) => handler(job!.data));
    },
    stop: () => boss.stop({ graceful: true, timeout: 20_000 }),
  } satisfies IngestQueue & CleanupQueue & Record<string, unknown>;
}

export type Queue = Awaited<ReturnType<typeof createQueue>>;
