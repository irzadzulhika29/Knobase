import { randomUUID } from "node:crypto";
import { EMBEDDING_DIM } from "../db/schema/app.ts";
import { HttpError, requestJson } from "../http.ts";
import type { ProjectRef, VectorHit, VectorStore } from "./types.ts";

/** Dokumentasi: https://docs.pinecone.io/reference/api/2026-10 */
const API_VERSION = "2026-10";
/** Batas Pinecone 2 MB dan 1.000 dokumen per permintaan; disisakan ruang. */
const MAX_UPSERT_BYTES = 1_800_000;
const MAX_UPSERT_DOCUMENTS = 1000;
const VISIBLE_TIMEOUT_MS = 60_000;

/** Hanya kolom yang ikut menentukan peringkat. Kolom lain otomatis menjadi metadata yang bisa difilter. */
const FIELDS = {
  embedding: { type: "dense_vector", dimension: EMBEDDING_DIM, metric: "cosine" },
  heading: { type: "string", full_text_search: {} },
  text: { type: "string", full_text_search: {} },
};

export type PineconeOptions = { apiKey: string; index: string; apiUrl?: string; retryDelayMs?: number };

type IndexModel = {
  host: string;
  status: { ready: boolean };
  schema: { fields: Record<string, { type: string; dimension?: number | null; metric?: string; full_text_search?: object | null }> };
};
type Match = { _id: string; documentId: string; heading?: string; page?: number; text: string };

export const PINECONE_API = "https://api.pinecone.io";
export const pineconeHeaders = (apiKey: string) => ({ "api-key": apiKey, "x-pinecone-api-version": API_VERSION });

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function describeIndex({ apiKey, index, apiUrl = PINECONE_API, retryDelayMs }: PineconeOptions) {
  try {
    return await requestJson<IndexModel>({
      label: "Pinecone (cek index)",
      method: "GET",
      url: `${apiUrl}/indexes/${encodeURIComponent(index)}`,
      headers: pineconeHeaders(apiKey),
      retryDelayMs,
    });
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return null;
    throw error;
  }
}

function schemaProblems({ schema }: IndexModel): string[] {
  const { embedding, heading, text } = schema.fields;
  const problems: string[] = [];
  if (embedding?.type !== "dense_vector" || embedding.dimension !== EMBEDDING_DIM || embedding.metric !== "cosine") {
    problems.push(`embedding harus dense_vector ${EMBEDDING_DIM} dimensi dengan metric cosine`);
  }
  if (!text?.full_text_search) problems.push("text harus string dengan full_text_search");
  if (!heading?.full_text_search) problems.push("heading harus string dengan full_text_search");
  return problems;
}

/** Membuat index bila belum ada. Index yang sudah ada hanya diperiksa, tidak pernah diubah atau dihapus. */
export async function ensureIndex(options: PineconeOptions): Promise<"dibuat" | "sudah ada"> {
  const { apiKey, index, apiUrl = PINECONE_API, retryDelayMs = 500 } = options;
  const existing = await describeIndex(options);
  if (existing) {
    const problems = schemaProblems(existing);
    if (problems.length === 0) return "sudah ada";
    throw new Error(
      `Index "${index}" sudah ada, tetapi schema-nya berbeda: ${problems.join("; ")}. Tidak ada yang diubah. ` +
        "Pakai nama lain lewat PINECONE_INDEX, atau hapus index itu sendiri di konsol Pinecone.",
    );
  }
  await requestJson({
    label: "Pinecone (buat index)",
    url: `${apiUrl}/indexes`,
    headers: pineconeHeaders(apiKey),
    // us-east-1 adalah satu-satunya region di paket Starter.
    body: { name: index, deployment: { deployment_type: "managed", cloud: "aws", region: "us-east-1" }, schema: { fields: FIELDS } },
    retryDelayMs,
  });
  const deadline = Date.now() + 120_000;
  while (!(await describeIndex(options))?.status.ready) {
    if (Date.now() > deadline) throw new Error(`Index "${index}" sudah dibuat tetapi belum siap. Jalankan lagi sebentar lagi.`);
    await wait(retryDelayMs * 4);
  }
  return "dibuat";
}

/** Satu namespace per project, jadi data antar pelanggan tidak pernah berada di ruang pencarian yang sama. */
export function pineconeVectors(options: PineconeOptions): VectorStore {
  const { apiKey, index, retryDelayMs = 500 } = options;
  let host: Promise<string> | undefined;

  const resolveHost = () =>
    (host ??= describeIndex(options)
      .then((found) => {
        if (!found) throw new Error(`Index Pinecone "${index}" belum ada. Jalankan "npm run pinecone:setup".`);
        return found.host.includes("://") ? found.host : `https://${found.host}`;
      })
      .catch((error) => {
        host = undefined;
        throw error;
      }));

  /** Namespace yang belum atau tidak lagi ada berarti tidak ada data, bukan galat: hasilnya `null`. */
  async function call<T>(scope: ProjectRef, step: string, path: string, body?: unknown): Promise<T | null> {
    try {
      return await requestJson<T>({
        label: `Pinecone (${step})`,
        method: body === undefined ? "DELETE" : "POST",
        url: `${await resolveHost()}/namespaces/${encodeURIComponent(scope.projectId)}${path}`,
        headers: pineconeHeaders(apiKey),
        body,
        retryDelayMs,
      });
    } catch (error) {
      if (error instanceof HttpError && error.status === 404 && step !== "simpan") return null;
      throw error;
    }
  }
  const find = async (scope: ProjectRef, body: object) =>
    (await call<{ matches: Match[] }>(scope, "cari", "/documents/search", body))?.matches ?? [];

  return {
    name: `pinecone/${index}`,

    async replace(doc, chunks) {
      const { documentId } = doc;
      // Membedakan potongan baru dari sisa proses sebelumnya yang id-nya sama.
      const run = randomUUID();
      let batch: object[] = [];
      let bytes = 0;
      const flush = async () => {
        if (batch.length) await call(doc, "simpan", "/documents/upsert", { documents: batch });
        [batch, bytes] = [[], 0];
      };
      for (const { ordinal, heading, page, text, embedding } of chunks) {
        const record = {
          _id: `${documentId}:${ordinal}`,
          documentId,
          ordinal,
          run,
          text,
          embedding,
          // Pinecone menolak metadata bernilai null.
          ...(heading === null ? {} : { heading }),
          ...(page === null ? {} : { page }),
        };
        const size = Buffer.byteLength(JSON.stringify(record)) + 1;
        if (batch.length === MAX_UPSERT_DOCUMENTS || bytes + size > MAX_UPSERT_BYTES) await flush();
        batch.push(record);
        bytes += size;
      }
      await flush();
      // Potongan lama yang tidak tertimpa, bila isi barunya lebih pendek.
      await call(doc, "buang sisa", "/documents/delete", {
        filter: { documentId: { $eq: documentId }, ordinal: { $gte: chunks.length } },
      });

      const last = chunks.at(-1);
      if (!last) return;
      // Data baru muncul dengan jeda. Penulisan diproses berurutan, jadi cukup menunggu potongan terakhir.
      const deadline = Date.now() + VISIBLE_TIMEOUT_MS;
      const probe = {
        top_k: 1,
        include_fields: [],
        score_by: [{ type: "dense_vector", fields: ["embedding"], values: last.embedding }],
        filter: { documentId: { $eq: documentId }, ordinal: { $eq: last.ordinal }, run: { $eq: run } },
      };
      while ((await find(doc, probe)).length === 0) {
        if (Date.now() > deadline) throw new Error("Pinecone (tunggu data) terlalu lama.");
        await wait(retryDelayMs);
      }
    },

    async search(scope, { words, vector, limit }) {
      const meaning = { type: "dense_vector", fields: ["embedding"], values: vector };
      const matches = await find(scope, {
        top_k: limit,
        include_fields: ["documentId", "heading", "page", "text"],
        ...(words.length
          ? { score_by: [meaning, { type: "text", fields: ["heading", "text"], query: words.join(" ") }], fusion: { type: "rrf" } }
          : { score_by: [meaning] }),
      });
      return matches.map(
        (m): VectorHit => ({ id: m._id, documentId: m.documentId, heading: m.heading ?? null, page: m.page ?? null, text: m.text }),
      );
    },

    async deleteDocument(doc) {
      await call(doc, "hapus file", "/documents/delete", { filter: { documentId: { $eq: doc.documentId } } });
    },

    async deleteProject(scope) {
      await call(scope, "hapus project", "");
    },
  };
}
