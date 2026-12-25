import { join } from "node:path";
import { serve } from "@hono/node-server";
import { createAi } from "@knobase/core/ai/index";
import { createDb } from "@knobase/core/db/client";
import { loadEnv } from "@knobase/core/env";
import { createVectors } from "@knobase/core/vectors/index";
import { createApp } from "./app.ts";

const env = loadEnv();
const { db, pool } = createDb(env.DATABASE_URL);
const app = createApp({
  db,
  ai: createAi(env),
  vectors: createVectors(env, db),
  monthlyCredits: env.MONTHLY_CREDITS,
  trustProxy: env.TRUST_PROXY,
  widgetFile: join(import.meta.dirname, "../../../packages/widget/dist/widget.js"),
});

const server = serve({ fetch: app.fetch, port: env.API_PORT }, () => console.log(`API siap di ${env.API_URL}`));

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => server.close(() => void pool.end().then(() => process.exit(0))));
}
