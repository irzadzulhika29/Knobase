import { eq } from "drizzle-orm";
import type { Ai } from "../ai/types.ts";
import type { Db } from "../db/client.ts";
import { chunk, document } from "../db/schema/index.ts";
import { storageKey } from "../documents.ts";
import { UserError } from "../errors.ts";
import type { FileStore } from "../storage.ts";
import { chunkSections } from "./chunk.ts";
import { extract } from "./extract.ts";

const EMBED_BATCH = 100;
/** Sekitar 1,5 juta token; membatasi biaya embedding dari satu file. */
const MAX_CHUNKS = 3000;

type Deps = { db: Db; ai: Pick<Ai, "embedder">; store: FileStore };

/**
 * Membaca, memotong, dan menyimpan satu file. Masalah pada file itu sendiri dicatat sebagai `failed`;
 * galat lain (jaringan, database) dilempar supaya queue mencoba lagi.
 */
export async function ingestDocument({ db, ai, store }: Deps, documentId: string): Promise<void> {
  const [doc] = await db
    .update(document)
    .set({ status: "processing", error: null, updatedAt: new Date() })
    .where(eq(document.id, documentId))
    .returning();
  if (!doc) return;

  try {
    const chunks = chunkSections(await extract(doc.kind, await store.get(storageKey(doc))));
    if (chunks.length > MAX_CHUNKS) {
      throw new UserError("too_long", "Teks di file ini terlalu panjang. Pecah menjadi beberapa file.");
    }

    const vectors: number[][] = [];
    for (let i = 0; i < chunks.length; i += EMBED_BATCH) {
      const texts = chunks.slice(i, i + EMBED_BATCH).map((c) => [doc.name, c.heading, c.text].filter(Boolean).join("\n"));
      vectors.push(...(await ai.embedder.embed(texts, "document")));
    }

    await db.transaction(async (tx) => {
      // File bisa saja dihapus selama embedding berjalan. Kunci barisnya sebelum menulis potongan.
      const [alive] = await tx.select({ id: document.id }).from(document).where(eq(document.id, doc.id)).for("update");
      if (!alive) return;
      await tx.delete(chunk).where(eq(chunk.documentId, doc.id));
      const rows = chunks.map((c, i) => ({
        ...c,
        workspaceId: doc.workspaceId,
        projectId: doc.projectId,
        documentId: doc.id,
        embedding: vectors[i]!,
        embeddingModel: ai.embedder.model,
      }));
      for (let i = 0; i < rows.length; i += 200) await tx.insert(chunk).values(rows.slice(i, i + 200));
      await tx
        .update(document)
        .set({ status: "ready", chunkCount: rows.length, updatedAt: new Date() })
        .where(eq(document.id, doc.id));
    });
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
