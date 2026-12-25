import { existsSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";

// Satu .env di akar repo dipakai web, API, dan worker.
const envFile = join(process.cwd(), "../../.env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const config: NextConfig = {
  transpilePackages: ["@knobase/core"],
  serverExternalPackages: ["pg", "pg-boss", "mammoth", "unpdf"],
  poweredByHeader: false,
  agentRules: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
};

export default config;
