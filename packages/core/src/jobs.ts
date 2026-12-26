import type { Ai } from "./ai/types.ts";
import type { Db } from "./db/client.ts";
import { cleanUp, findStaleDocuments, type IngestQueue } from "./documents.ts";
import type { JobHandlers } from "./queue.ts";
import { indexTag, ingestDocument, markFailed } from "./rag/ingest.ts";
import { clearOldRateLimits } from "./rate-limit.ts";
import type { FileStore } from "./storage.ts";
import type { VectorStore } from "./vectors/types.ts";

type Deps = { db: Db; ai: Pick<Ai, "embedder">; store: FileStore; vectors: VectorStore };

export const MAINTAIN_EVERY_MS = 5 * 60_000;

/** Pekerjaan di belakang layar, sama untuk worker maupun server web di Vercel. */
export function createJobs(deps: Deps): JobHandlers & { maintain(queue: IngestQueue): Promise<void> } {
  return {
    async ingest(documentId, lastAttempt) {
      const startedAt = Date.now();
      try {
        await ingestDocument(deps, documentId);
        console.log(`[jobs] ${documentId} selesai dalam ${Date.now() - startedAt} ms`);
      } catch (error) {
        if (lastAttempt) await markFailed(deps.db, documentId, "File gagal diproses karena gangguan sistem. Coba lagi nanti.");
        throw error;
      }
    },
    cleanup: (target) => cleanUp(deps, target),
    async maintain(queue) {
      try {
        for (const id of await findStaleDocuments(deps.db, indexTag(deps.vectors, deps.ai.embedder))) await queue.enqueue(id);
        await clearOldRateLimits(deps.db);
      } catch (error) {
        console.error("[jobs] pemeliharaan gagal:", error);
      }
    },
  };
}
