import { createHash, randomUUID } from "node:crypto";
import { and, count, desc, eq, inArray, lt, or, sql } from "drizzle-orm";
import type { Db, Tx } from "./db/client.ts";
import { document } from "./db/schema/index.ts";
import { isUuid, UserError } from "./errors.ts";
import { MAX_FILE_BYTES } from "./limits.ts";
import { getProject } from "./projects.ts";
import { detectKind } from "./rag/extract.ts";
import type { FileStore } from "./storage.ts";
import type { DocumentRef, ProjectRef, VectorStore } from "./vectors/types.ts";

export { MAX_FILE_BYTES };
export const MAX_FILES_PER_PROJECT = 200;

export type Document = typeof document.$inferSelect;
export interface IngestQueue {
  enqueue(documentId: string): Promise<void>;
}
/** Satu file, atau seluruh project bila `documentId` kosong. */
export type CleanupTarget = ProjectRef & Partial<DocumentRef>;
export interface CleanupQueue {
  /** Dikirim di dalam transaksi penghapusan: baris hilang dan job tercatat bersama, atau tidak sama sekali. */
  cleanup(target: CleanupTarget, tx: Tx): Promise<void>;
}
type Deps = { db: Db; store: FileStore; queue: IngestQueue };

export const storageKey = (d: Pick<Document, "id" | "workspaceId" | "projectId">) =>
  `${d.workspaceId}/${d.projectId}/${d.id}`;

const owned = (workspaceId: string, projectId: string, documentId: string) =>
  and(eq(document.id, documentId), eq(document.projectId, projectId), eq(document.workspaceId, workspaceId));

export async function uploadDocument(
  { db, store, queue }: Deps,
  workspaceId: string,
  projectId: string,
  file: { name: string; bytes: Uint8Array },
): Promise<Document> {
  if (!(await getProject(db, workspaceId, projectId))) throw new UserError("not_found", "Project tidak ditemukan.");
  if (file.bytes.length === 0) throw new UserError("empty_file", "File ini kosong.");
  if (file.bytes.length > MAX_FILE_BYTES) throw new UserError("too_large", "Ukuran file maksimal 20 MB.");

  // Hanya untuk ditampilkan; lokasi penyimpanan tidak pernah memakai nama dari pengguna.
  const name = file.name.replace(/[\u0000-\u001f\u007f]/g, "").split(/[\\/]/).pop()!.trim().slice(0, 200) || "Tanpa nama";
  const kind = detectKind(name, file.bytes);
  const sha256 = createHash("sha256").update(file.bytes).digest("hex");

  const [total] = await db.select({ n: count() }).from(document).where(eq(document.projectId, projectId));
  if (total!.n >= MAX_FILES_PER_PROJECT) {
    throw new UserError("too_many_files", `Satu project maksimal ${MAX_FILES_PER_PROJECT} file.`);
  }

  const id = randomUUID();
  const key = storageKey({ id, workspaceId, projectId });
  await store.put(key, file.bytes);
  const [row] = await db
    .insert(document)
    .values({ id, workspaceId, projectId, name, kind, size: file.bytes.length, sha256 })
    .onConflictDoNothing({ target: [document.projectId, document.sha256] })
    .returning();
  if (!row) {
    await store.delete(key);
    const [same] = await db
      .select({ name: document.name })
      .from(document)
      .where(and(eq(document.projectId, projectId), eq(document.sha256, sha256)));
    throw new UserError("duplicate", `File dengan isi yang sama sudah ada: ${same?.name ?? name}.`);
  }
  await queue.enqueue(row.id);
  return row;
}

export async function listDocuments(db: Db, workspaceId: string, projectId: string): Promise<Document[]> {
  if (!isUuid(projectId)) return [];
  return db
    .select()
    .from(document)
    .where(and(eq(document.workspaceId, workspaceId), eq(document.projectId, projectId)))
    .orderBy(desc(document.createdAt));
}

export async function deleteDocument(
  { db, queue }: { db: Db; queue: CleanupQueue },
  workspaceId: string,
  projectId: string,
  documentId: string,
): Promise<boolean> {
  if (!isUuid(projectId) || !isUuid(documentId)) return false;
  return db.transaction(async (tx) => {
    const rows = await tx.delete(document).where(owned(workspaceId, projectId, documentId)).returning({ id: document.id });
    if (rows.length === 0) return false;
    await queue.cleanup({ workspaceId, projectId, documentId }, tx);
    return true;
  });
}

/** Membuang vektor dan file asli yang barisnya sudah dihapus. Aman diulang. */
export async function cleanUp(
  { vectors, store }: { vectors: VectorStore; store: FileStore },
  { workspaceId, projectId, documentId }: CleanupTarget,
): Promise<void> {
  if (documentId) {
    await vectors.deleteDocument({ workspaceId, projectId, documentId });
    await store.delete(storageKey({ id: documentId, workspaceId, projectId }));
  } else {
    await vectors.deleteProject({ workspaceId, projectId });
    await store.delete(`${workspaceId}/${projectId}`);
  }
}

export async function retryDocument(
  { db, queue }: Omit<Deps, "store">,
  workspaceId: string,
  projectId: string,
  documentId: string,
): Promise<boolean> {
  if (!isUuid(projectId) || !isUuid(documentId)) return false;
  const [row] = await db
    .update(document)
    .set({ status: "queued", error: null, updatedAt: new Date() })
    .where(and(owned(workspaceId, projectId, documentId), eq(document.status, "failed")))
    .returning({ id: document.id });
  if (!row) return false;
  await queue.enqueue(row.id);
  return true;
}

/**
 * File yang perlu dimasukkan lagi ke queue: tertinggal karena proses mati,
 * atau diindeks dengan model embedding atau tempat vektor yang sudah diganti.
 */
export async function findStaleDocuments(db: Db, currentTag: string, now = new Date()): Promise<string[]> {
  const cutoff = new Date(now.getTime() - 15 * 60_000);
  const rows = await db
    .select({ id: document.id })
    .from(document)
    .where(
      or(
        and(inArray(document.status, ["queued", "processing"]), lt(document.updatedAt, cutoff)),
        and(
          eq(document.status, "ready"),
          sql`${document.indexedWith} is distinct from ${currentTag}`,
        ),
      ),
    );
  return rows.map((r) => r.id);
}
