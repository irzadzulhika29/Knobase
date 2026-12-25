import "server-only";
import { createAi } from "@knobase/core/ai/index";
import { createAuth } from "@knobase/core/auth";
import { createDb } from "@knobase/core/db/client";
import { loadEnv } from "@knobase/core/env";
import { createQueue, type Queue } from "@knobase/core/queue";
import { createDiskStore } from "@knobase/core/storage";

function create() {
  const env = loadEnv();
  const { db } = createDb(env.DATABASE_URL);
  let queue: Promise<Queue> | undefined;
  return {
    env,
    db,
    ai: createAi(env),
    store: createDiskStore(env.STORAGE_DIR),
    auth: createAuth(db, { secret: env.BETTER_AUTH_SECRET, baseURL: env.BETTER_AUTH_URL }),
    /** Dibuka saat pertama dibutuhkan, dan dicoba lagi bila sebelumnya gagal. */
    queue: () =>
      (queue ??= createQueue(env.DATABASE_URL).catch((error) => {
        queue = undefined;
        throw error;
      })),
  };
}

// Disimpan di globalThis supaya hot reload tidak terus membuka koneksi baru.
const globals = globalThis as unknown as { knobaseServices?: ReturnType<typeof create> };

export const services = () => (globals.knobaseServices ??= create());
