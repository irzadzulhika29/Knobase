import { and, eq, inArray } from "drizzle-orm";
import type { Ai } from "../ai/types.ts";
import { keywords } from "../ai/words.ts";
import type { Db } from "../db/client.ts";
import { document } from "../db/schema/index.ts";
import type { VectorHit, VectorStore } from "../vectors/types.ts";
import { indexTag } from "./ingest.ts";

const CANDIDATES = 20;

export type RetrievedChunk = VectorHit & { documentName: string };

export async function retrieve(
  { db, ai, vectors }: { db: Db; ai: Pick<Ai, "embedder" | "reranker">; vectors: VectorStore },
  { workspaceId, projectId, query, limit = 6 }: { workspaceId: string; projectId: string; query: string; limit?: number },
): Promise<RetrievedChunk[]> {
  const [vector] = await ai.embedder.embed([query], "query");
  const words = [...new Set(keywords(query))].slice(0, 50);
  const hits = await vectors.search({ workspaceId, projectId }, { words, vector: vector!, limit: CANDIDATES });
  if (hits.length === 0) return [];

  // Database yang menentukan file mana yang boleh menjawab; sisa vektor dari file terhapus dibuang di sini.
  const documents = await db
    .select({ id: document.id, name: document.name })
    .from(document)
    .where(
      and(
        eq(document.workspaceId, workspaceId),
        eq(document.projectId, projectId),
        eq(document.status, "ready"),
        eq(document.indexedWith, indexTag(vectors, ai.embedder)),
        inArray(document.id, [...new Set(hits.map((h) => h.documentId))]),
      ),
    );
  const names = new Map(documents.map((d) => [d.id, d.name]));
  const candidates = hits.flatMap((hit) => {
    const documentName = names.get(hit.documentId);
    return documentName === undefined ? [] : [{ ...hit, documentName }];
  });
  if (candidates.length === 0) return [];

  try {
    const order = await ai.reranker.rerank(
      query,
      candidates.map((c) => [c.documentName, c.heading, c.text].filter(Boolean).join("\n")),
      limit,
    );
    return order.flatMap((i) => candidates[i] ?? []);
  } catch (error) {
    // Pengurutan ulang hanya penyempurna; hasil gabungan tetap layak dipakai.
    console.error("[rag] rerank gagal, memakai urutan gabungan:", error);
    return candidates.slice(0, limit);
  }
}
