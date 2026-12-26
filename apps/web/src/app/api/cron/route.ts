import { timingSafeEqual } from "node:crypto";
import { apiError } from "@/lib/api";
import { runJobs } from "@/lib/jobs";
import { services } from "@/lib/server";

/** Batas paket gratis Vercel, dalam detik. File diproses setelah balasan terkirim. */
export const maxDuration = 300;

/** Dipanggil Vercel sekali sehari: mengerjakan job yang tertinggal, dan menjaga database gratis tidak dijeda. */
export async function GET(request: Request) {
  const { env } = services();
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  if (!env.CRON_SECRET || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return apiError(401, "unauthorized", "Alamat ini hanya untuk penjadwal.");
  }
  if (env.JOBS === "inline") await runJobs();
  return Response.json({ ok: true });
}
