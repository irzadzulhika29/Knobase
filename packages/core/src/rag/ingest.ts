import { eq } from "drizzle-orm";
import type { Ai, Embedder } from "../ai/types.ts";
import type { Db } from "../db/client.ts";
import { document } from "../db/schema/index.ts";
import { storageKey } from "../documents.ts";
import { UserError } from "../errors.ts";
import { getProject } from "../projects.ts";
import type { FileStore } from "../storage.ts";
import type { VectorStore } from "../vectors/types.ts";
import { chunkSections } from "./chunk.ts";
import { extract } from "./extract.ts";

/** Sekitar 40 ribu token, di bawah batas 60 ribu token per permintaan bge-m3 di Cloudflare. */
const EMBED_BATCH = 50;
/** Sekitar 1,5 juta token; membatasi biaya embedding dari satu file. */
const MAX_CHUNKS = 3000;

type Deps = { db: Db; ai: Pick<Ai, "embedder">; store: FileStore; vectors: VectorStore };

/** Dicatat di setiap file. Bila tempat atau modelnya diganti, file diproses ulang. */
export const indexTag = (vectors: VectorStore, embedder: Embedder) => `${vectors.name}:${embedder.model}`;

/**
 * Membaca, memotong, dan menyimpan satu file. Masalah pada file itu sendiri dicatat sebagai `failed`;
 * galat lain (jaringan, database) dilempar supaya queue mencoba lagi.
 */
export async function ingestDocument({ db, ai, store, vectors }: Deps, documentId: string): Promise<void> {
  const [doc] = await db
    .update(document)
    .set({ status: "processing", error: null, updatedAt: new Date() })
    .where(eq(document.id, documentId))
    .returning();
  if (!doc) return;
  const ref = { workspaceId: doc.workspaceId, projectId: doc.projectId };

  try {
    const chunks = chunkSections(await extract(doc.kind, await store.get(storageKey(doc))));
    if (chunks.length > MAX_CHUNKS) {
      throw new UserError("too_long", "Teks di file ini terlalu panjang. Pecah menjadi beberapa file.");
    }

    const embeddings: number[][] = [];
    for (let i = 0; i < chunks.length; i += EMBED_BATCH) {
      const texts = chunks.slice(i, i + EMBED_BATCH).map((c) => [doc.name, c.heading, c.text].filter(Boolean).join("\n"));
      embeddings.push(...(await ai.embedder.embed(texts, "document")));
    }

    await vectors.replace({ ...ref, documentId }, chunks.map((c, i) => ({ ...c, embedding: embeddings[i]! })));
    const [alive] = await db
      .update(document)
      .set({ status: "ready", chunkCount: chunks.length, indexedWith: indexTag(vectors, ai.embedder), updatedAt: new Date() })
      .where(eq(document.id, documentId))
      .returning({ id: document.id });
    if (alive) return;
    // File dihapus selama diproses, mungkin setelah job hapusnya selesai. Buang lagi yang baru saja ditulis.
    if (await getProject(db, doc.workspaceId, doc.projectId)) await vectors.deleteDocument({ ...ref, documentId });
    else await vectors.deleteProject(ref);
  } catch (error) {
    if (!(error instanceof UserError)) throw error;
    await markFailed(db, documentId, error.message);
  }
}

export async function markFailed(db: Db, documentId: string, reason: string): Promise<void> {
  await db
    .update(document)
    .set({ status: "failed", error: reason, updatedAt: new Date() })
    .where(eq(document.id, documentId));
}
