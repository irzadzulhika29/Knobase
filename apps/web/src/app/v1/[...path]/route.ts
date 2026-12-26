import { createApp } from "@knobase/api/app";
import { services } from "@/lib/server";

let app: ReturnType<typeof createApp> | undefined;

/** API publik yang sama dengan `apps/api`, supaya di Vercel cukup satu proyek dan satu alamat. */
function handler(request: Request) {
  const { db, ai, vectors, env } = services();
  app ??= createApp({ db, ai, vectors, monthlyCredits: env.MONTHLY_CREDITS, trustProxy: env.TRUST_PROXY });
  return app.fetch(request);
}

export { handler as GET, handler as OPTIONS, handler as POST };
