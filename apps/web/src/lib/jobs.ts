import "server-only";
import { createJobs, MAINTAIN_EVERY_MS } from "@knobase/core/jobs";
import { after } from "next/server";
import { services } from "./server";

/** Fungsi Vercel berhenti di detik ke-300. Sisanya untuk menyelesaikan job yang sudah terlanjur diambil. */
const TAKE_JOBS_FOR_MS = 180_000;
let maintainedAt = 0;

export async function runJobs(): Promise<void> {
  const { queue: open, ...deps } = services();
  const queue = await open();
  const jobs = createJobs(deps);
  if (Date.now() - maintainedAt > MAINTAIN_EVERY_MS) {
    maintainedAt = Date.now();
    await queue.supervise();
    await jobs.maintain(queue);
  }
  await queue.drain(jobs, Date.now() + TAKE_JOBS_FOR_MS);
}

/** Dipanggil setelah menambah job. Dengan worker terpisah tidak melakukan apa pun. */
export function runJobsAfterReply(): void {
  if (services().env.JOBS !== "inline") return;
  after(() => runJobs().catch((error) => console.error("[jobs]", error)));
}
