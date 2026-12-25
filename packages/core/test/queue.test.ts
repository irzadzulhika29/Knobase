import { randomUUID } from "node:crypto";
import { afterAll, expect, test, vi } from "vitest";
import { createQueue } from "../src/queue.ts";

const url = process.env.TEST_DATABASE_URL!;
const worker = await createQueue(url, { worker: true });
const sender = await createQueue(url);
afterAll(() => Promise.all([worker.stop(), sender.stop()]));

test("file yang sama hanya antre sekali, dan yang gagal dicoba lagi", async () => {
  const [once, flaky] = [randomUUID(), randomUUID()];
  await sender.enqueue(once);
  await sender.enqueue(once);
  await sender.enqueue(flaky);

  const calls: string[] = [];
  await worker.work(async (id, lastAttempt) => {
    calls.push(id);
    expect(lastAttempt).toBe(false);
    if (id === flaky && calls.filter((c) => c === flaky).length === 1) throw new Error("gangguan sementara");
  });
  await vi.waitFor(() => expect(calls.filter((c) => c === flaky)).toHaveLength(2), { timeout: 25_000, interval: 200 });
  expect(calls.filter((c) => c === once)).toHaveLength(1);
}, 30_000);
