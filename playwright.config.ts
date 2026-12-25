import { defineConfig } from "@playwright/test";
import { localDatabaseUrl } from "./packages/core/src/db/local.ts";

process.loadEnvFile(".env");

/** Port, database, dan penyimpanan lokal sendiri, jadi `npm run dev` boleh tetap menyala. AI selalu simulasi. */
const env = {
  DATABASE_URL: localDatabaseUrl("knobase_e2e"),
  BETTER_AUTH_URL: "http://localhost:3101",
  API_URL: "http://localhost:4100",
  API_PORT: "4100",
  STORAGE_DIR: "test-results/storage",
  AI_MODE: "fake",
  SUPABASE_URL: "",
  SUPABASE_SECRET_KEY: "",
};
const server = { env, stdout: "ignore", stderr: "pipe", timeout: 30_000 } as const;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: env.BETTER_AUTH_URL,
    // Edge sudah ada di Windows. Di mesin lain: PLAYWRIGHT_CHANNEL=chrome, atau kosongkan setelah `npx playwright install`.
    channel: process.env.PLAYWRIGHT_CHANNEL ?? "msedge",
    locale: "id-ID",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: [
    { ...server, command: "npm run start -w @knobase/web -- -p 3101", url: "http://localhost:3101/masuk" },
    { ...server, command: "node apps/api/src/server.ts", url: "http://localhost:4100/health" },
    { ...server, command: "node apps/api/src/worker.ts", wait: { stdout: /siap/i }, stdout: "pipe" },
  ],
});
