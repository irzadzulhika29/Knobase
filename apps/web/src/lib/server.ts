import "server-only";
import { createAi } from "@knobase/core/ai/index";
import { createAuth } from "@knobase/core/auth";
import { createDb } from "@knobase/core/db/client";
import { createMailer } from "@knobase/core/email";
import { loadEnv } from "@knobase/core/env";
import { createQueue, type Queue } from "@knobase/core/queue";
import { createStore } from "@knobase/core/storage";
import { createVectors } from "@knobase/core/vectors/index";
import { attachDatabasePool, waitUntil } from "@vercel/functions";

/** Koneksi disimpan di globalThis supaya hot reload tidak terus membuka yang baru. */
const shared = globalThis as unknown as { knobaseDb?: ReturnType<typeof createDb>; knobaseQueue?: Promise<Queue> };

function create() {
  const env = loadEnv();
  if (!shared.knobaseDb) {
    shared.knobaseDb = createDb(env.DATABASE_URL, 4);
    // Di Vercel, koneksi ditutup sebelum fungsinya dibekukan. Di tempat lain tidak berpengaruh.
    attachDatabasePool(shared.knobaseDb.pool);
  }
  const { db } = shared.knobaseDb;
  const mailer = createMailer(env, { development: process.env.NODE_ENV === "development" });
  return {
    env,
    db,
    ai: createAi(env),
    vectors: createVectors(env, db),
    store: createStore(env),
    /** Lupa kata sandi hanya ditawarkan bila emailnya bisa dikirim. */
    canResetPassword: mailer !== undefined,
    auth: createAuth(db, { secret: env.BETTER_AUTH_SECRET, baseURL: env.BETTER_AUTH_URL, mailer, background: waitUntil }),
    /** Dibuka saat pertama dibutuhkan, dan dicoba lagi bila sebelumnya gagal. */
    queue: () =>
      (shared.knobaseQueue ??= createQueue(env.DATABASE_URL).catch((error) => {
        shared.knobaseQueue = undefined;
        throw error;
      })),
  };
}

let instance: ReturnType<typeof create> | undefined;

/** Dibuat saat pertama dipakai, bukan saat diimpor, supaya `next build` tidak butuh .env. */
export const services = () => (instance ??= create());
