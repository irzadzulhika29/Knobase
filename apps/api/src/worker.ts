import { chatIsSimulated, searchIsSimulated } from "@knobase/core/ai/catalog";
import { createAi } from "@knobase/core/ai/index";
import { createDb } from "@knobase/core/db/client";
import { findStaleDocuments } from "@knobase/core/documents";
import { loadEnv } from "@knobase/core/env";
import { createQueue } from "@knobase/core/queue";
import { ingestDocument, markFailed } from "@knobase/core/rag/ingest";
import { clearOldRateLimits } from "@knobase/core/rate-limit";
import { createDiskStore } from "@knobase/core/storage";

const env = loadEnv();
const { db, pool } = createDb(env.DATABASE_URL, 5);
const deps = { db, ai: createAi(env), store: createDiskStore(env.STORAGE_DIR) };
const queue = await createQueue(env.DATABASE_URL, { worker: true });

await queue.work(async (documentId, lastAttempt) => {
  const startedAt = Date.now();
  try {
    await ingestDocument(deps, documentId);
    console.log(`[worker] ${documentId} selesai dalam ${Date.now() - startedAt} ms`);
  } catch (error) {
    if (lastAttempt) await markFailed(db, documentId, "File gagal diproses karena gangguan sistem. Coba lagi nanti.");
    throw error;
  }
});

async function maintain() {
  try {
    for (const id of await findStaleDocuments(db, deps.ai.embedder.model)) await queue.enqueue(id);
    await clearOldRateLimits(db);
  } catch (error) {
    console.error("[worker] pemeliharaan gagal:", error);
  }
}
await maintain();
const timer = setInterval(maintain, 5 * 60_000);

const mode = (simulated: boolean) => (simulated ? "simulasi" : "aktif");
console.log(`Worker siap. Pencarian: ${mode(searchIsSimulated(env))}, chat: ${mode(chatIsSimulated(env))}`);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    clearInterval(timer);
    await queue.stop();
    await pool.end();
    process.exit(0);
  });
}
