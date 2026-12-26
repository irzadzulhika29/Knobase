import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { fakeEmbedder, fakeReranker } from "../src/ai/fake.ts";
import type { Embedder } from "../src/ai/types.ts";
import { chunk, document } from "../src/db/schema/index.ts";
import {
  beginUpload,
  type CleanupTarget,
  cleanUp,
  deleteDocument,
  findStaleDocuments,
  finishUpload,
  listDocuments,
  retryDocument,
  storageKey,
  uploadDocument,
} from "../src/documents.ts";
import { MAX_WORKSPACE_BYTES } from "../src/limits.ts";
import { createProject, deleteProject } from "../src/projects.ts";
import { indexTag, ingestDocument } from "../src/rag/ingest.ts";
import { retrieve } from "../src/rag/retrieve.ts";
import { createDiskStore } from "../src/storage.ts";
import { localVectors } from "../src/vectors/local.ts";
import type { VectorStore } from "../src/vectors/types.ts";
import { testDb } from "./helpers.ts";

const { db, newWorkspace } = testDb();
const ai = { embedder: fakeEmbedder, reranker: fakeReranker };
const vectors = localVectors(db);
const tag = indexTag(vectors, fakeEmbedder);
const bytes = (text: string) => new TextEncoder().encode(text);

async function setup() {
  const store = createDiskStore(await mkdtemp(join(tmpdir(), "knobase-")));
  const queued: string[] = [];
  const removed: CleanupTarget[] = [];
  const queue = {
    enqueue: async (id: string) => void queued.push(id),
    cleanup: async (target: CleanupTarget) => void removed.push(target),
  };
  const ws = await newWorkspace();
  const { id: projectId } = await createProject(db, ws, { name: "Toko" });
  const deps = { db, store, queue, ai, vectors };
  const upload = (name: string, text: string) => uploadDocument(deps, ws, projectId, { name, bytes: bytes(text) });
  const chunksOf = (id: string) => db.select().from(chunk).where(eq(chunk.documentId, id));
  const statusOf = async (id: string) => (await db.select().from(document).where(eq(document.id, id)))[0];
  return { deps, store, queued, removed, ws, projectId, upload, chunksOf, statusOf };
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

test("total ukuran file satu workspace dibatasi, termasuk lintas project", async () => {
  const s = await setup();
  const doc = await s.upload("a.txt", "Halo");
  await db.update(document).set({ size: MAX_WORKSPACE_BYTES - 10 }).where(eq(document.id, doc.id));
  const other = await createProject(db, s.ws, { name: "Kedua" });
  await expect(uploadDocument(s.deps, s.ws, other.id, { name: "b.txt", bytes: bytes("lebih dari sepuluh") })).rejects.toMatchObject({ code: "storage_full" });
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
  expect(s.removed).toEqual([{ workspaceId: s.ws, projectId: s.projectId, documentId: doc.id }]);
  for (const target of [...s.removed, ...s.removed]) await cleanUp(s.deps, target);
  await expect(s.store.get(storageKey(doc))).rejects.toThrow();
});

/** Tempat vektor yang tidak ikut terhapus bersama baris file, seperti Pinecone. */
function remoteVectors() {
  const saved = new Map<string, string>();
  const store: VectorStore = {
    name: "jauh",
    replace: async (doc, chunks) => chunks.forEach((c) => saved.set(`${doc.projectId}/${doc.documentId}:${c.ordinal}`, c.text)),
    search: async (scope) =>
      [...saved].filter(([key]) => key.startsWith(scope.projectId)).map(([key, text]) => {
        const id = key.split("/")[1]!;
        return { id, documentId: id.split(":")[0]!, heading: null, page: null, text };
      }),
    deleteDocument: async (doc) => [...saved.keys()].forEach((key) => key.includes(doc.documentId) && saved.delete(key)),
    deleteProject: async (scope) => [...saved.keys()].forEach((key) => key.startsWith(scope.projectId) && saved.delete(key)),
  };
  return { saved, store };
}

test("job hapus yang mendahului penulisan vektor tetap tidak menyisakan apa pun", async () => {
  for (const removeProject of [false, true]) {
    const s = await setup();
    const doc = await s.upload("a.txt", "Isi yang akan dihapus");
    const { saved, store } = remoteVectors();
    const deps = { ...s.deps, vectors: store };
    const slow: VectorStore = {
      ...store,
      async replace(target, chunks) {
        if (removeProject) await deleteProject(deps, s.ws, s.projectId);
        else await deleteDocument(deps, s.ws, s.projectId, doc.id);
        for (const removed of s.removed) await cleanUp(deps, removed);
        await store.replace(target, chunks);
      },
    };
    await ingestDocument({ ...deps, vectors: slow }, doc.id);
    expect(saved.size).toBe(0);
  }
});

test("vektor sisa dari file yang sudah dihapus atau belum siap tidak pernah dipakai menjawab", async () => {
  const s = await setup();
  const { saved, store } = remoteVectors();
  const deps = { ...s.deps, vectors: store };
  const [gone, kept] = [await s.upload("lama.txt", "Harga lama 10.000"), await s.upload("baru.txt", "Harga baru 12.000")];
  await ingestDocument(deps, gone.id);
  await ingestDocument(deps, kept.id);
  await deleteDocument(deps, s.ws, s.projectId, gone.id);
  expect(saved.size).toBe(2);
  const find = () => retrieve({ db, ai, vectors: store }, { workspaceId: s.ws, projectId: s.projectId, query: "harga" });
  expect((await find()).map((c) => c.documentName)).toEqual(["baru.txt"]);
  await db.update(document).set({ status: "processing" }).where(eq(document.id, kept.id));
  expect(await find()).toEqual([]);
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
  expect(await findStaleDocuments(db, tag)).not.toContain(ready.id);
  expect(await findStaleDocuments(db, "model-baru")).toContain(ready.id);
  expect(await findStaleDocuments(db, tag)).not.toContain(waiting.id);
  expect(await findStaleDocuments(db, tag, new Date(Date.now() + 3_600_000))).toContain(waiting.id);
});

test("pencarian dibatasi ke satu project dan menemukan kode produk persis", async () => {
  const [a, b] = [await setup(), await setup()];
  const filler = Array.from({ length: 30 }, (_, i) => `# Produk ${i}\n\nKopi nomor ${i} harga Rp${i}0.000`).join("\n\n");
  const doc = await a.upload("katalog.md", `${filler}\n\n# Grinder\n\nKode SKU-8841, garansi satu tahun.`);
  const other = await b.upload("lain.md", "# Grinder\n\nKode SKU-8841 milik toko lain.");
  await ingestDocument(a.deps, doc.id);
  await ingestDocument(b.deps, other.id);

  const found = await retrieve({ db, ai, vectors }, { workspaceId: a.ws, projectId: a.projectId, query: "apa itu SKU-8841?" });
  expect(found[0]).toMatchObject({ heading: "Grinder", documentName: "katalog.md" });
  expect(found.length).toBeLessThanOrEqual(6);
  expect(found.every((c) => c.documentId === doc.id)).toBe(true);
  expect(await retrieve({ db, ai, vectors }, { workspaceId: b.ws, projectId: a.projectId, query: "SKU-8841" })).toEqual([]);
});

test("pencarian tetap jalan saat rerank gagal atau pertanyaannya hanya tanda baca", async () => {
  const s = await setup();
  const doc = await s.upload("a.txt", "Buka jam delapan pagi");
  await ingestDocument(s.deps, doc.id);
  const broken = { embedder: fakeEmbedder, reranker: { rerank: () => Promise.reject(new Error("mati")) } };
  const scope = { workspaceId: s.ws, projectId: s.projectId };
  expect(await retrieve({ db, ai: broken, vectors }, { ...scope, query: "jam buka" })).toHaveLength(1);
  await expect(retrieve({ db, ai, vectors }, { ...scope, query: "?? ' & | !" })).resolves.toHaveLength(1);
});

test("unggah langsung: file diperiksa setelah sampai, dan penyelesaian ganda tidak merusaknya", async () => {
  const s = await setup();
  const deps = { ...s.deps, store: { ...s.store, uploadUrl: async (key: string) => `https://penyimpanan.contoh/${key}` } };
  const begin = (name = "faq.md") => beginUpload(deps, s.ws, s.projectId, { name, size: 10 });
  const { documentId, url } = await begin();
  const key = storageKey({ id: documentId, workspaceId: s.ws, projectId: s.projectId });
  expect(url).toBe(`https://penyimpanan.contoh/${key}`);
  // Unggahan yang ditinggalkan dibersihkan nanti.
  expect(s.removed).toEqual([{ workspaceId: s.ws, projectId: s.projectId, documentId, onlyIfAbandoned: true }]);
  const finish = (id = documentId, ws = s.ws) => finishUpload(deps, ws, s.projectId, { documentId: id, name: "faq.md" });
  await expect(finish()).rejects.toMatchObject({ code: "not_uploaded" });

  await s.store.put(key, bytes("# Jam\n\nBuka 08.00."));
  await expect(finish(documentId, await newWorkspace())).rejects.toMatchObject({ code: "not_found" });
  const [first, second] = await Promise.all([finish(), finish()]);
  expect([first.id, second.id, (await finish()).id]).toEqual([documentId, documentId, documentId]);
  expect(await s.store.get(key)).toEqual(bytes("# Jam\n\nBuka 08.00."));
  await cleanUp(deps, s.removed[0]!);
  expect(await s.store.get(key)).toEqual(bytes("# Jam\n\nBuka 08.00."));
  await ingestDocument(deps, documentId);
  expect(await s.statusOf(documentId)).toMatchObject({ status: "ready" });
});

test("unggah langsung yang ditolak atau ditinggalkan tidak menyisakan file", async () => {
  const s = await setup();
  const deps = { ...s.deps, store: { ...s.store, uploadUrl: async (key: string) => key } };
  await s.upload("a.txt", "Halo dunia");
  for (const [text, code] of [["Halo dunia", "duplicate"], ["", "empty_file"], ["\u0000\u0001", "unsupported_type"]] as const) {
    const { documentId, url } = await beginUpload(deps, s.ws, s.projectId, { name: "b.txt", size: 10 });
    await s.store.put(url, bytes(text));
    await expect(finishUpload(deps, s.ws, s.projectId, { documentId, name: "b.txt" })).rejects.toMatchObject({ code });
    await expect(s.store.get(url)).rejects.toThrow();
  }
  const { url } = await beginUpload(deps, s.ws, s.projectId, { name: "c.txt", size: 10 });
  await s.store.put(url, bytes("ditinggalkan"));
  await cleanUp(deps, s.removed.at(-1)!);
  await expect(s.store.get(url)).rejects.toThrow();

  await expect(beginUpload(deps, s.ws, s.projectId, { name: "d.txt", size: 20 * 1024 * 1024 + 1 })).rejects.toMatchObject({ code: "too_large" });
  await expect(beginUpload(deps, await newWorkspace(), s.projectId, { name: "d.txt", size: 1 })).rejects.toMatchObject({ code: "not_found" });
});
