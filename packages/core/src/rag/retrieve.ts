import { and, cosineDistance, desc, eq, inArray, sql } from "drizzle-orm";
import type { Ai } from "../ai/types.ts";
import { keywords } from "../ai/words.ts";
import type { Db } from "../db/client.ts";
import { chunk, document } from "../db/schema/index.ts";
import { rrf } from "./rrf.ts";

const CANDIDATES = 20;

export type RetrievedChunk = {
  id: string;
  text: string;
  heading: string | null;
  page: number | null;
  documentId: string;
  documentName: string;
};

export async function retrieve(
  { db, ai }: { db: Db; ai: Pick<Ai, "embedder" | "reranker"> },
  { workspaceId, projectId, query, limit = 6 }: { workspaceId: string; projectId: string; query: string; limit?: number },
): Promise<RetrievedChunk[]> {
  const scope = and(
    eq(chunk.workspaceId, workspaceId),
    eq(chunk.projectId, projectId),
    eq(chunk.embeddingModel, ai.embedder.model),
  );
  const [vector] = await ai.embedder.embed([query], "query");
  const byMeaning = db
    .select({ id: chunk.id })
    .from(chunk)
    .where(scope)
    .orderBy(cosineDistance(chunk.embedding, vector!))
    .limit(CANDIDATES);

  // Cukup salah satu kata yang cocok; urutannya diatur oleh ts_rank.
  const words = keywords(query).join(" ");
  const tsquery = sql`replace(plainto_tsquery('simple', ${words})::text, '&', '|')::tsquery`;
  const byWords = db
    .select({ id: chunk.id })
    .from(chunk)
    .where(and(scope, sql`${chunk.tsv} @@ ${tsquery}`))
    .orderBy(desc(sql`ts_rank(${chunk.tsv}, ${tsquery})`), chunk.id)
    .limit(CANDIDATES);

  const [meaning, exact] = await Promise.all([byMeaning, words ? byWords : []]);
  const ids = rrf([meaning.map((r) => r.id), exact.map((r) => r.id)]);
  if (ids.length === 0) return [];

  const rows = await db
    .select({
      id: chunk.id,
      text: chunk.text,
      heading: chunk.heading,
      page: chunk.page,
      documentId: chunk.documentId,
      documentName: document.name,
    })
    .from(chunk)
    .innerJoin(document, eq(document.id, chunk.documentId))
    .where(and(scope, inArray(chunk.id, ids)));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const candidates = ids.flatMap((id) => byId.get(id) ?? []);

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
