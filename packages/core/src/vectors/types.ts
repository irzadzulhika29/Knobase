import type { ChunkInput } from "../rag/chunk.ts";

export type ProjectRef = { workspaceId: string; projectId: string };
export type DocumentRef = ProjectRef & { documentId: string };
export type VectorChunk = ChunkInput & { embedding: number[] };
export type VectorHit = { id: string; documentId: string; heading: string | null; page: number | null; text: string };

/** Tempat potongan teks dan vektornya. Pemanggil wajib mencocokkan hasil pencarian ke tabel `document`. */
export interface VectorStore {
  /** Ikut dicatat di file, supaya pindah tempat penyimpanan memicu pemrosesan ulang. */
  readonly name: string;
  /** Mengganti semua potongan satu file. Selesai hanya bila potongan barunya sudah bisa dicari. */
  replace(doc: DocumentRef, chunks: VectorChunk[]): Promise<void>;
  /** Gabungan kecocokan makna dan kata, dari yang paling relevan. */
  search(scope: ProjectRef, query: { words: string[]; vector: number[]; limit: number }): Promise<VectorHit[]>;
  /** Aman diulang walau datanya sudah tidak ada. */
  deleteDocument(doc: DocumentRef): Promise<void>;
  deleteProject(scope: ProjectRef): Promise<void>;
}
