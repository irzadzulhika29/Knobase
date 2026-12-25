import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { fakeEmbedder, fakeReranker } from "../src/ai/fake.ts";
import type { Embedder } from "../src/ai/types.ts";
import { chunk, document } from "../src/db/schema/index.ts";
import {
  deleteDocument,
  findStaleDocuments,
  listDocuments,
  retryDocument,
  storageKey,
  uploadDocument,
} from "../src/documents.ts";
import { createProject } from "../src/projects.ts";
import { ingestDocument } from "../src/rag/ingest.ts";
import { retrieve } from "../src/rag/retrieve.ts";
import { createDiskStore } from "../src/storage.ts";
import { testDb } from "./helpers.ts";

const { db, newWorkspace } = testDb();
const ai = { embedder: fakeEmbedder, reranker: fakeReranker };
const bytes = (text: string) => new TextEncoder().encode(text);

async function setup() {
  const store = createDiskStore(await mkdtemp(join(tmpdir(), "knobase-")));
  const queued: string[] = [];
  const queue = { enqueue: async (id: string) => void queued.push(id) };
  const ws = await newWorkspace();
  const { id: projectId } = await createProject(db, ws, { name: "Toko" });
  const deps = { db, store, queue, ai };
  const upload = (name: string, text: string) => uploadDocument(deps, ws, projectId, { name, bytes: bytes(text) });
  const chunksOf = (id: string) => db.select().from(chunk).where(eq(chunk.documentId, id));
  const statusOf = async (id: string) => (await db.select().from(document).where(eq(document.id, id)))[0];
  return { deps, store, queued, ws, projectId, upload, chunksOf, statusOf };
}

test("unggah masuk queue lalu siap dipakai, dan proses ulang tidak menggandakan potongan", async () => {
  const s = await setup();
  const doc = await s.upload("../../faq toko.md", "# Retur\n\nBarang bisa diretur 7 hari.\n\n# Jam\n\nBuka 08.00.");
  expect(doc).toMatchObject({ name: "faq toko.md", kind: "md", status: "queued" });
  expect(s.queued).toEqual([doc.id]);

  await ingestDocument(s.deps, doc.id);
  await ingestDocument(s.deps, doc.id);
  expect(await s.statusOf(doc.id)).toMatchObject({ status: "ready", chunkCount: 2, error: null });
  expect((await s.chunksOf(doc.id)).map((c) => c.heading).sort()).toEqual(["Jam", "Retur"]);
});

test("isi yang sama ditolak walau namanya berbeda", async () => {
  const s = await setup();
  await s.upload("a.txt", "Halo dunia");
  await expect(s.upload("b.txt", "Halo dunia")).rejects.toThrow("sudah ada: a.txt");
  expect(await listDocuments(db, s.ws, s.projectId)).toHaveLength(1);
});

test("file kosong, terlalu besar, atau untuk project milik orang lain ditolak", async () => {
  const s = await setup();
  await expect(s.upload("a.txt", "")).rejects.toMatchObject({ code: "empty_file" });
  await expect(
    uploadDocument(s.deps, s.ws, s.projectId, { name: "a.txt", bytes: new Uint8Array(20 * 1024 * 1024 + 1).fill(65) }),
  ).rejects.toMatchObject({ code: "too_large" });
  await expect(
    uploadDocument(s.deps, await newWorkspace(), s.projectId, { name: "a.txt", bytes: bytes("x") }),
  ).rejects.toMatchObject({ code: "not_found" });
});

test("file bermasalah berstatus gagal dengan alasan, dan bisa dicoba lagi", async () => {
  const s = await setup();
  const doc = await uploadDocument(s.deps, s.ws, s.projectId, { name: "rusak.pdf", bytes: bytes("%PDF-1.7 rusak") });
  await ingestDocument(s.deps, doc.id);
  expect(await s.statusOf(doc.id)).toMatchObject({ status: "failed", error: expect.stringContaining("tidak bisa dibaca") });
  expect(await retryDocument(s.deps, await newWorkspace(), s.projectId, doc.id)).toBe(false);
  expect(await retryDocument(s.deps, s.ws, s.projectId, doc.id)).toBe(true);
  expect(s.queued).toEqual([doc.id, doc.id]);
});

test("file yang dihapus di tengah proses tidak meninggalkan potongan", async () => {
  const s = await setup();
  const doc = await s.upload("a.txt", "Isi yang akan dihapus");
  const embedder: Embedder = {
    model: fakeEmbedder.model,
    async embed(texts, kind) {
      expect(await deleteDocument(s.deps, s.ws, s.projectId, doc.id)).toBe(true);
      return fakeEmbedder.embed(texts, kind);
    },
  };
  await ingestDocument({ ...s.deps, ai: { embedder } }, doc.id);
  expect(await s.chunksOf(doc.id)).toEqual([]);
  await expect(s.store.get(storageKey(doc))).rejects.toThrow();
});

test("gangguan sementara dilempar supaya queue mencoba lagi", async () => {
  const s = await setup();
  const doc = await s.upload("a.txt", "Isi");
  const embedder: Embedder = { model: "x", embed: () => Promise.reject(new Error("jaringan putus")) };
  await expect(ingestDocument({ ...s.deps, ai: { embedder } }, doc.id)).rejects.toThrow("jaringan putus");
});

test("workspace lain tidak bisa melihat atau menghapus file", async () => {
  const s = await setup();
  const doc = await s.upload("a.txt", "Rahasia");
  const other = await newWorkspace();
  expect(await listDocuments(db, other, s.projectId)).toEqual([]);
  expect(await deleteDocument(s.deps, other, s.projectId, doc.id)).toBe(false);
  expect(await s.store.get(storageKey(doc))).toEqual(bytes("Rahasia"));
});

test("file tertinggal dan file dengan model embedding lama ditemukan untuk diproses ulang", async () => {
  const s = await setup();
  const ready = await s.upload("a.txt", "Sudah siap");
  await ingestDocument(s.deps, ready.id);
  const waiting = await s.upload("b.txt", "Masih menunggu");
  expect(await findStaleDocuments(db, fakeEmbedder.model)).not.toContain(ready.id);
  expect(await findStaleDocuments(db, "model-baru")).toContain(ready.id);
  expect(await findStaleDocuments(db, fakeEmbedder.model)).not.toContain(waiting.id);
  expect(await findStaleDocuments(db, fakeEmbedder.model, new Date(Date.now() + 3_600_000))).toContain(waiting.id);
});

test("pencarian dibatasi ke satu project dan menemukan kode produk persis", async () => {
  const [a, b] = [await setup(), await setup()];
  const filler = Array.from({ length: 30 }, (_, i) => `# Produk ${i}\n\nKopi nomor ${i} harga Rp${i}0.000`).join("\n\n");
  const doc = await a.upload("katalog.md", `${filler}\n\n# Grinder\n\nKode SKU-8841, garansi satu tahun.`);
  const other = await b.upload("lain.md", "# Grinder\n\nKode SKU-8841 milik toko lain.");
  await ingestDocument(a.deps, doc.id);
  await ingestDocument(b.deps, other.id);

  const found = await retrieve({ db, ai }, { workspaceId: a.ws, projectId: a.projectId, query: "apa itu SKU-8841?" });
  expect(found[0]).toMatchObject({ heading: "Grinder", documentName: "katalog.md" });
  expect(found.length).toBeLessThanOrEqual(6);
  expect(found.every((c) => c.documentId === doc.id)).toBe(true);
  expect(await retrieve({ db, ai }, { workspaceId: b.ws, projectId: a.projectId, query: "SKU-8841" })).toEqual([]);
});

test("pencarian tetap jalan saat rerank gagal atau pertanyaannya hanya tanda baca", async () => {
  const s = await setup();
  const doc = await s.upload("a.txt", "Buka jam delapan pagi");
  await ingestDocument(s.deps, doc.id);
  const broken = { embedder: fakeEmbedder, reranker: { rerank: () => Promise.reject(new Error("mati")) } };
  const scope = { workspaceId: s.ws, projectId: s.projectId };
  expect(await retrieve({ db, ai: broken }, { ...scope, query: "jam buka" })).toHaveLength(1);
  await expect(retrieve({ db, ai }, { ...scope, query: "?? ' & | !" })).resolves.toHaveLength(1);
});
