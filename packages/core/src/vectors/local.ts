import { and, cosineDistance, desc, eq, inArray, sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { chunk, document } from "../db/schema/index.ts";
import { rrf } from "../rag/rrf.ts";
import type { VectorStore } from "./types.ts";

/** pgvector di database aplikasi: untuk tes dan mode simulasi. */
export function localVectors(db: Db): VectorStore {
  return {
    name: "lokal",
    async replace({ workspaceId, projectId, documentId }, chunks) {
      await db.transaction(async (tx) => {
        // File bisa saja dihapus selama embedding berjalan. Kunci barisnya sebelum menulis potongan.
        const [alive] = await tx.select({ id: document.id }).from(document).where(eq(document.id, documentId)).for("update");
        if (!alive) return;
        await tx.delete(chunk).where(eq(chunk.documentId, documentId));
        const rows = chunks.map((c) => ({ ...c, workspaceId, projectId, documentId }));
        for (let i = 0; i < rows.length; i += 200) await tx.insert(chunk).values(rows.slice(i, i + 200));
      });
    },
    async search({ workspaceId, projectId }, { words, vector, limit }) {
      const scope = and(eq(chunk.workspaceId, workspaceId), eq(chunk.projectId, projectId));
      const byMeaning = db
        .select({ id: chunk.id })
        .from(chunk)
        .where(scope)
        .orderBy(cosineDistance(chunk.embedding, vector))
        .limit(limit);
      // Cukup salah satu kata yang cocok; urutannya diatur oleh ts_rank.
      const tsquery = sql`replace(plainto_tsquery('simple', ${words.join(" ")})::text, '&', '|')::tsquery`;
      const byWords = db
        .select({ id: chunk.id })
        .from(chunk)
        .where(and(scope, sql`${chunk.tsv} @@ ${tsquery}`))
        .orderBy(desc(sql`ts_rank(${chunk.tsv}, ${tsquery})`), chunk.id)
        .limit(limit);
      const [meaning, exact] = await Promise.all([byMeaning, words.length ? byWords : []]);
      const ids = rrf([meaning.map((r) => r.id), exact.map((r) => r.id)]).slice(0, limit);
      if (ids.length === 0) return [];
      const rows = await db
        .select({ id: chunk.id, documentId: chunk.documentId, heading: chunk.heading, page: chunk.page, text: chunk.text })
        .from(chunk)
        .where(inArray(chunk.id, ids));
      const byId = new Map(rows.map((r) => [r.id, r]));
      return ids.flatMap((id) => byId.get(id) ?? []);
    },
    async deleteDocument({ documentId }) {
      await db.delete(chunk).where(eq(chunk.documentId, documentId));
    },
    async deleteProject({ projectId }) {
      await db.delete(chunk).where(eq(chunk.projectId, projectId));
    },
  };
}
