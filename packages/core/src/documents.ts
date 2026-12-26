import { createHash, randomUUID } from "node:crypto";
import { and, count, desc, eq, inArray, lt, or, sql, sum } from "drizzle-orm";
import type { Db, Tx } from "./db/client.ts";
import { document } from "./db/schema/index.ts";
import { isUuid, UserError } from "./errors.ts";
import { MAX_FILE_BYTES, MAX_WORKSPACE_BYTES, UPLOADS_PER_HOUR } from "./limits.ts";
import { getProject } from "./projects.ts";
import { detectKind } from "./rag/extract.ts";
import { hitRateLimit } from "./rate-limit.ts";
import type { FileStore } from "./storage.ts";
import type { DocumentRef, ProjectRef, VectorStore } from "./vectors/types.ts";

export { MAX_FILE_BYTES };
export const MAX_FILES_PER_PROJECT = 200;

export type Document = typeof document.$inferSelect;
export interface IngestQueue {
  enqueue(documentId: string): Promise<void>;
}
/** Satu file, atau seluruh project bila `documentId` kosong. */
export type CleanupTarget = ProjectRef &
  Partial<DocumentRef> & {
    /** Untuk unggahan langsung: hanya dibuang bila filenya tidak pernah masuk daftar. */
    onlyIfAbandoned?: true;
  };
export interface CleanupQueue {
  /** Dikirim di dalam transaksi penghapusan: baris hilang dan job tercatat bersama, atau tidak sama sekali. */
  cleanup(target: CleanupTarget, tx: Tx, delaySec?: number): Promise<void>;
}
type Deps = { db: Db; store: FileStore; queue: IngestQueue };

export const storageKey = (d: Pick<Document, "id" | "workspaceId" | "projectId">) =>
  `${d.workspaceId}/${d.projectId}/${d.id}`;

const owned = (workspaceId: string, projectId: string, documentId: string) =>
  and(eq(document.id, documentId), eq(document.projectId, projectId), eq(document.workspaceId, workspaceId));

/** Yang bisa ditolak sebelum isi filenya dibaca. */
async function checkRoom(db: Db, workspaceId: string, projectId: string, size: number): Promise<void> {
  if (!(await getProject(db, workspaceId, projectId))) throw new UserError("not_found", "Project tidak ditemukan.");
  if (size > MAX_FILE_BYTES) throw new UserError("too_large", "Ukuran file maksimal 20 MB.");
  const [total] = await db.select({ n: count() }).from(document).where(eq(document.projectId, projectId));
  if (total!.n >= MAX_FILES_PER_PROJECT) {
    throw new UserError("too_many_files", `Satu project maksimal ${MAX_FILES_PER_PROJECT} file.`);
  }
  const [stored] = await db.select({ bytes: sum(document.size).mapWith(Number) }).from(document).where(eq(document.workspaceId, workspaceId));
  if ((stored!.bytes ?? 0) + size > MAX_WORKSPACE_BYTES) {
    throw new UserError("storage_full", `Semua file di workspace ini maksimal ${MAX_WORKSPACE_BYTES / 1024 / 1024} MB. Hapus file yang tidak dipakai.`);
  }
}

function inspect(file: { name: string; bytes: Uint8Array }) {
  if (file.bytes.length === 0) throw new UserError("empty_file", "File ini kosong.");
  // Hanya untuk ditampilkan; lokasi penyimpanan tidak pernah memakai nama dari pengguna.
  const name = file.name.replace(/[\u0000-\u001f\u007f]/g, "").split(/[\\/]/).pop()!.trim().slice(0, 200) || "Tanpa nama";
  return {
    name,
    kind: detectKind(name, file.bytes),
    size: file.bytes.length,
    sha256: createHash("sha256").update(file.bytes).digest("hex"),
  };
}

type NewDocument = ReturnType<typeof inspect> & Pick<Document, "id" | "workspaceId" | "projectId">;

/** Mencatat file yang isinya sudah tersimpan, lalu memasukkannya ke antrean. */
async function register({ db, store, queue }: Deps, values: NewDocument): Promise<Document> {
  const [row] = await db.insert(document).values(values).onConflictDoNothing().returning();
  if (row) {
    await queue.enqueue(row.id);
    return row;
  }
  const [same] = await db
    .select()
    .from(document)
    .where(and(eq(document.projectId, values.projectId), eq(document.sha256, values.sha256)));
  // Permintaan yang sama terkirim dua kali: filenya sudah tercatat, jangan dibuang.
  if (same?.id === values.id) return same;
  await store.delete(storageKey(values));
  throw new UserError("duplicate", `File dengan isi yang sama sudah ada: ${same?.name ?? values.name}.`);
}

export async function uploadDocument(
  deps: Deps,
  workspaceId: string,
  projectId: string,
  file: { name: string; bytes: Uint8Array },
): Promise<Document> {
  await checkRoom(deps.db, workspaceId, projectId, file.bytes.length);
  const values = { ...inspect(file), id: randomUUID(), workspaceId, projectId };
  await deps.store.put(storageKey(values), file.bytes);
  return register(deps, values);
}

/** Alamat unggah Supabase berlaku dua jam. */
const ABANDONED_AFTER_SEC = 3 * 3600;

/** Unggah langsung ke penyimpanan, tanpa melewati server yang membatasi ukuran permintaan. Dilanjutkan `finishUpload`. */
export async function beginUpload(
  { db, store, queue }: { db: Db; store: FileStore; queue: CleanupQueue },
  workspaceId: string,
  projectId: string,
  file: { name: string; size: number },
): Promise<{ documentId: string; url: string }> {
  if (!store.uploadUrl) throw new UserError("direct_upload_unavailable", "Unggah langsung tidak tersedia di server ini.");
  await checkRoom(db, workspaceId, projectId, file.size);
  // Isi yang sudah terunggah tetapi belum dicatat tidak terhitung di atas, jadi jumlah alamatnya yang dibatasi.
  const { ok } = await hitRateLimit(db, `upload:${workspaceId}`, { limit: UPLOADS_PER_HOUR, windowSec: 3600 });
  if (!ok) throw new UserError("rate_limited", "Terlalu banyak unggahan dalam satu jam. Coba lagi nanti.");
  const documentId = randomUUID();
  const url = await store.uploadUrl(storageKey({ id: documentId, workspaceId, projectId }));
  await db.transaction((tx) => queue.cleanup({ workspaceId, projectId, documentId, onlyIfAbandoned: true }, tx, ABANDONED_AFTER_SEC));
  return { documentId, url };
}

/** Isi file baru diperiksa di sini, karena server belum pernah melihatnya. */
export async function finishUpload(
  deps: Deps,
  workspaceId: string,
  projectId: string,
  { documentId, name }: { documentId: string; name: string },
): Promise<Document> {
  const { db, store } = deps;
  if (!isUuid(projectId) || !isUuid(documentId)) throw new UserError("not_found", "File tidak ditemukan.");
  // Harus lebih dulu: file yang sudah tercatat tidak boleh ikut terhapus oleh penolakan di bawah.
  const [known] = await db.select().from(document).where(owned(workspaceId, projectId, documentId));
  if (known) return known;
  if (!(await getProject(db, workspaceId, projectId))) throw new UserError("not_found", "Project tidak ditemukan.");

  const key = storageKey({ id: documentId, workspaceId, projectId });
  const bytes = await store.get(key).catch((error) => {
    console.error("[unggah]", error);
    throw new UserError("not_uploaded", "File belum sampai di penyimpanan. Coba unggah lagi.");
  });
  let values: NewDocument;
  try {
    await checkRoom(db, workspaceId, projectId, bytes.length);
    values = { ...inspect({ name, bytes }), id: documentId, workspaceId, projectId };
  } catch (error) {
    if (error instanceof UserError) await store.delete(key);
    throw error;
  }
  return register(deps, values);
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
  { db, vectors, store }: { db: Db; vectors: VectorStore; store: FileStore },
  { workspaceId, projectId, documentId, onlyIfAbandoned }: CleanupTarget,
): Promise<void> {
  if (documentId && onlyIfAbandoned) {
    const [kept] = await db.select({ id: document.id }).from(document).where(eq(document.id, documentId));
    if (!kept) await store.delete(storageKey({ id: documentId, workspaceId, projectId }));
    return;
  }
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
