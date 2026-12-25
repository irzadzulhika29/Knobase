import { randomUUID } from "node:crypto";
import { afterAll, expect, test, vi } from "vitest";
import type { CleanupTarget } from "../src/documents.ts";
import { createQueue } from "../src/queue.ts";
import { testDb } from "./helpers.ts";

const url = process.env.TEST_DATABASE_URL!;
const worker = await createQueue(url, { worker: true });
const sender = await createQueue(url);
const { db } = testDb();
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

test("job hapus batal bersama transaksinya, dan dicoba lagi sampai berhasil", async () => {
  const target = () => ({ workspaceId: "w", projectId: randomUUID(), documentId: randomUUID() });
  const [cancelled, kept] = [target(), target()];
  await expect(
    db.transaction(async (tx) => {
      await sender.cleanup(cancelled, tx);
      throw new Error("batal");
    }),
  ).rejects.toThrow("batal");
  await db.transaction((tx) => sender.cleanup(kept, tx));

  const calls: CleanupTarget[] = [];
  await worker.workCleanup(async (job) => {
    calls.push(job);
    if (calls.length === 1) throw new Error("Pinecone mati");
  });
  await vi.waitFor(() => expect(calls).toHaveLength(2), { timeout: 25_000, interval: 200 });
  expect(calls).toEqual([kept, kept]);
}, 30_000);
