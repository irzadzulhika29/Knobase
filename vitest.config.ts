import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "server",
          include: ["packages/core/test/**/*.test.ts", "apps/api/test/**/*.test.ts"],
          globalSetup: ["packages/core/test/global-setup.ts"],
          testTimeout: 15_000,
        },
      },
      {
        test: { name: "widget", include: ["packages/widget/test/**/*.test.ts"], environment: "happy-dom" },
      },
    ],
  },
});
