import { join } from "node:path";
import { avatarUrl } from "@knobase/core/avatars";
import { serve } from "@hono/node-server";
import { createAi } from "@knobase/core/ai/index";
import { createDb } from "@knobase/core/db/client";
import { loadEnv } from "@knobase/core/env";
import { createVectors } from "@knobase/core/vectors/index";
import { createApp } from "./app.ts";

const env = loadEnv();
// Jatah koneksi Supabase gratis hanya 15 untuk semua proses: web 4+1, API 3, worker 2+2.
const { db, pool } = createDb(env.DATABASE_URL, 3);
const app = createApp({
  db,
  ai: createAi(env),
  vectors: createVectors(env, db),
  monthlyCredits: env.MONTHLY_CREDITS,
  trustProxy: env.TRUST_PROXY,
  avatarUrl: (id) => avatarUrl(env, id),
  widgetFile: join(import.meta.dirname, "../../../packages/widget/dist/widget.js"),
});

const server = serve({ fetch: app.fetch, port: env.API_PORT }, () => console.log(`API siap di ${env.API_URL}`));

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => server.close(() => void pool.end().then(() => process.exit(0))));
}
