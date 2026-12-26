import { sql } from "drizzle-orm";
import { fromDrizzle, type Job, type JobWithMetadata, PgBoss } from "pg-boss";
import type { Tx } from "./db/client.ts";
import { connectionConfig } from "./db/connection.ts";
import type { CleanupQueue, CleanupTarget, IngestQueue } from "./documents.ts";

const INGEST = "ingest";
const CLEANUP = "cleanup";

export type JobHandlers = {
  ingest: (documentId: string, lastAttempt: boolean) => Promise<void>;
  cleanup: (target: CleanupTarget) => Promise<void>;
};

export async function createQueue(url: string, { worker = false, schema }: { worker?: boolean; schema?: string } = {}) {
  // Hanya worker yang menjalankan pemeliharaan; proses lain cukup mengirim job.
  const boss = new PgBoss({ ...connectionConfig(url), schema, supervise: worker, schedule: worker, max: worker ? 2 : 1 });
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
    async work(handler: JobHandlers["ingest"]) {
      await boss.work(
        INGEST,
        { includeMetadata: true, batchSize: 1, localConcurrency: 2, pollingIntervalSeconds: 1 },
        async ([job]: JobWithMetadata<{ documentId: string }>[]) => handler(job!.data.documentId, job!.retryCount >= job!.retryLimit),
      );
    },
    async cleanup(target: CleanupTarget, tx: Tx, delaySec?: number) {
      await boss.send(CLEANUP, target, { db: fromDrizzle(tx, sql), startAfter: delaySec });
    },
    /**
     * Pengganti worker untuk server yang tidak hidup terus: mengerjakan job yang sudah waktunya, lalu selesai.
     * Tidak mengambil job baru setelah `deadline`. Yang gagal kembali ke antrean untuk panggilan berikutnya.
     */
    async drain({ ingest, cleanup }: JobHandlers, deadline: number) {
      const next = async (name: string, run: (job: JobWithMetadata<any>) => Promise<void>) => {
        const [job] = await boss.fetch<any>(name, { includeMetadata: true });
        if (!job) return false;
        try {
          await run(job);
          await boss.complete(name, job.id);
        } catch (error) {
          console.error(`[queue] ${name} ${job.id} gagal:`, error);
          await boss.fail(name, job.id, { message: String(error) });
        }
        return true;
      };
      while (
        Date.now() < deadline &&
        ((await next(INGEST, (job) => ingest(job.data.documentId, job.retryCount >= job.retryLimit))) ||
          (await next(CLEANUP, (job) => cleanup(job.data))))
      );
    },
    /** Mengembalikan job yang prosesnya mati di tengah jalan ke antrean. Worker melakukannya sendiri. */
    supervise: () => boss.supervise(),
    async workCleanup(handler: JobHandlers["cleanup"]) {
      await boss.work(CLEANUP, { batchSize: 1, pollingIntervalSeconds: 2 }, async ([job]: Job<CleanupTarget>[]) => handler(job!.data));
    },
    stop: () => boss.stop({ graceful: true, timeout: 20_000 }),
  } satisfies IngestQueue & CleanupQueue & Record<string, unknown>;
}

export type Queue = Awaited<ReturnType<typeof createQueue>>;
