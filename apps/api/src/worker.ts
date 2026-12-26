import { chatIsSimulated, searchIsSimulated } from "@knobase/core/ai/catalog";
import { createAi } from "@knobase/core/ai/index";
import { createDb } from "@knobase/core/db/client";
import { loadEnv } from "@knobase/core/env";
import { createJobs, MAINTAIN_EVERY_MS } from "@knobase/core/jobs";
import { createQueue } from "@knobase/core/queue";
import { createStore } from "@knobase/core/storage";
import { createVectors } from "@knobase/core/vectors/index";

const env = loadEnv();
const { db, pool } = createDb(env.DATABASE_URL, 2);
const jobs = createJobs({ db, ai: createAi(env), store: createStore(env), vectors: createVectors(env, db) });
const queue = await createQueue(env.DATABASE_URL, { worker: true });

await queue.work(jobs.ingest);
await queue.workCleanup(jobs.cleanup);
await jobs.maintain(queue);
const timer = setInterval(() => jobs.maintain(queue), MAINTAIN_EVERY_MS);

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
