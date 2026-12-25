import { type JobWithMetadata, PgBoss } from "pg-boss";
import type { IngestQueue } from "./documents.ts";

const INGEST = "ingest";

export async function createQueue(url: string, { worker = false } = {}) {
  // Hanya worker yang menjalankan pemeliharaan; proses lain cukup mengirim job.
  const boss = new PgBoss({ connectionString: url, supervise: worker, schedule: worker, max: worker ? 5 : 2 });
  boss.on("error", (error) => console.error("[queue]", error.message));
  await boss.start();
  await boss.createQueue(INGEST, { policy: "short", retryLimit: 3, retryDelay: 5, retryBackoff: true, expireInSeconds: 600 });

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
    stop: () => boss.stop({ graceful: true, timeout: 20_000 }),
  } satisfies IngestQueue & Record<string, unknown>;
}

export type Queue = Awaited<ReturnType<typeof createQueue>>;
