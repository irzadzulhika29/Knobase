import { createServer } from "node:http";
import { afterAll, beforeEach, describe, expect, test, vi } from "vitest";
import { bgeEmbedder, pineconeReranker } from "../src/ai/live.ts";
import { EMBEDDING_DIM } from "../src/db/schema/app.ts";
import { ensureIndex, pineconeVectors } from "../src/vectors/pinecone.ts";

type Doc = Record<string, unknown> & { _id: string };
type Call = { method: string; path: string; body: any; headers: Record<string, unknown> };

/** Tiruan kecil API Pinecone 2026-10 dan Cloudflare: bentuk permintaan dan balasannya mengikuti dokumentasi resmi. */
const namespaces = new Map<string, Map<string, Doc>>();
let calls: Call[] = [];
let failures: { match: RegExp; status: number; times: number }[] = [];
let hiddenSearches = 0;
let index: any = null;

const matches = (doc: Doc, filter: Record<string, Record<string, unknown>> = {}) =>
  Object.entries(filter).every(([key, rule]) =>
    Object.entries(rule).every(([op, value]) => (op === "$eq" ? doc[key] === value : Number(doc[key]) >= Number(value))),
  );

const server = createServer(async (req, res) => {
  let raw = "";
  for await (const part of req) raw += part;
  const body = raw ? JSON.parse(raw) : undefined;
  const path = req.url!;
  calls.push({ method: req.method!, path, body, headers: req.headers });
  const send = (status: number, value: unknown = {}) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(value));
  };
  const failure = failures.find((f) => f.match.test(path) && f.times > 0);
  if (failure) {
    failure.times--;
    return send(failure.status, { status: failure.status, error: { code: "X", message: "gangguan" } });
  }
  if (path === "/ai/v1/embeddings") {
    const data = body.input.map((text: string, i: number) => ({ index: i, embedding: new Array(EMBEDDING_DIM).fill(text.length) }));
    return send(200, { data: data.reverse() });
  }
  if (path === "/rerank") {
    const data = body.documents.map((_: unknown, i: number) => ({ index: i, score: i / 10 })).reverse();
    return send(200, { model: body.model, data: data.slice(0, body.top_n), usage: { rerank_units: 1 } });
  }
  if (path === "/indexes" && req.method === "POST") {
    index = { name: body.name, host: base, status: { ready: true, state: "Ready" }, schema: body.schema, deployment: body.deployment };
    return send(201, index);
  }
  if (path === "/indexes/knobase") return index ? send(200, index) : send(404, { error: { code: "NOT_FOUND" } });

  const [, ns, action] = /^\/namespaces\/([^/]+)(?:\/documents\/(\w+))?$/.exec(path)!;
  const docs = namespaces.get(ns!);
  if (!action) return namespaces.delete(ns!) ? send(200) : send(404, { error: { code: "NOT_FOUND" } });
  if (action === "upsert") {
    const target = docs ?? namespaces.set(ns!, new Map()).get(ns!)!;
    for (const doc of body.documents) target.set(doc._id, doc);
    return send(202, { upserted_count: body.documents.length });
  }
  if (!docs) return send(404, { error: { code: "NOT_FOUND" } });
  if (action === "delete") {
    for (const doc of [...docs.values()]) if (matches(doc, body.filter)) docs.delete(doc._id);
    return send(202, {});
  }
  if (hiddenSearches > 0) {
    hiddenSearches--;
    return send(200, { matches: [], namespace: ns, usage: { read_units: 1 } });
  }
  const found = [...docs.values()].filter((d) => matches(d, body.filter)).slice(0, body.top_k);
  send(200, { matches: found.map(({ embedding: _, ...d }) => ({ ...d, _score: 0.5 })), namespace: ns, usage: { read_units: 1 } });
});
await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
afterAll(() => void server.close());

const options = { apiKey: "uji", index: "knobase", apiUrl: base, retryDelayMs: 1 };
const scope = { workspaceId: "w1", projectId: "p1" };
const doc = { ...scope, documentId: "d1" };
const piece = (ordinal: number, extra = {}) => ({
  ordinal,
  heading: null,
  page: null,
  text: `teks ${ordinal}`,
  embedding: new Array(EMBEDDING_DIM).fill(0.1),
  ...extra,
});

beforeEach(async () => {
  namespaces.clear();
  failures = [];
  hiddenSearches = 0;
  index = null;
  await ensureIndex(options);
  calls = [];
});

describe("index", () => {
  test("dibuat dengan schema yang cocok untuk bge-m3 dan pencarian kata, lalu dipakai ulang", async () => {
    index = null;
    expect(await ensureIndex(options)).toBe("dibuat");
    const { body, headers } = calls.find((c) => c.method === "POST")!;
    expect(headers).toMatchObject({ "api-key": "uji", "x-pinecone-api-version": "2026-10" });
    expect(body).toMatchObject({
      name: "knobase",
      deployment: { deployment_type: "managed", cloud: "aws", region: "us-east-1" },
      schema: {
        fields: {
          embedding: { type: "dense_vector", dimension: 1024, metric: "cosine" },
          text: { type: "string", full_text_search: {} },
          heading: { type: "string", full_text_search: {} },
        },
      },
    });
    expect(await ensureIndex(options)).toBe("sudah ada");
  });

  test("index lama dengan schema berbeda ditolak dan tidak diubah", async () => {
    index.schema.fields.embedding.dimension = 1536;
    await expect(ensureIndex(options)).rejects.toThrow("schema");
    expect(calls.every((c) => c.method === "GET")).toBe(true);
  });

  test("index yang belum dibuat memberi petunjuk yang jelas", async () => {
    index = null;
    await expect(pineconeVectors(options).search(scope, { words: ["a"], vector: [1], limit: 1 })).rejects.toThrow("pinecone:setup");
  });
});

describe("potongan", () => {
  test("proses ulang menimpa dan membuang sisa potongan lama, tanpa menyentuh file lain", async () => {
    const store = pineconeVectors(options);
    await store.replace({ ...doc, documentId: "d2" }, [piece(0), piece(1), piece(2)]);
    await store.replace(doc, [piece(0, { heading: "Harga", page: 3 }), piece(1), piece(2)]);
    await store.replace(doc, [piece(0, { text: "baru" })]);
    const saved = [...namespaces.get("p1")!.values()];
    expect(saved.filter((d) => d.documentId === "d1")).toMatchObject([{ _id: "d1:0", text: "baru", ordinal: 0 }]);
    expect(saved.filter((d) => d.documentId === "d2")).toHaveLength(3);
    // Pinecone menolak metadata bernilai null.
    expect(calls.flatMap((c) => c.body?.documents ?? []).flatMap((d: Doc) => Object.values(d))).not.toContain(null);
  });

  test("file besar dikirim bertahap di bawah batas 2 MB", async () => {
    const heavy = { text: "x".repeat(2400), embedding: new Array(EMBEDDING_DIM).fill(-0.012345678901234567) };
    await pineconeVectors(options).replace(doc, Array.from({ length: 130 }, (_, i) => piece(i, heavy)));
    const uploads = calls.filter((c) => c.path.endsWith("/upsert"));
    expect(uploads.length).toBeGreaterThan(1);
    expect(Math.max(...uploads.map((c) => JSON.stringify(c.body).length))).toBeLessThan(2_000_000);
    expect(namespaces.get("p1")!.size).toBe(130);
  });

  test("menunggu sampai potongannya benar-benar bisa dicari", async () => {
    hiddenSearches = 3;
    await pineconeVectors(options).replace(doc, [piece(0)]);
    expect(calls.filter((c) => c.path.endsWith("/search"))).toHaveLength(4);
  });

  test("pencarian menggabungkan makna dan kata dalam satu permintaan", async () => {
    const store = pineconeVectors(options);
    await store.replace(doc, [piece(0, { heading: "Harga", page: 3 }), piece(1)]);
    calls = [];
    const hits = await store.search(scope, { words: ["harga", "latte"], vector: [0.5], limit: 20 });
    expect(hits).toEqual([
      { id: "d1:0", documentId: "d1", heading: "Harga", page: 3, text: "teks 0" },
      { id: "d1:1", documentId: "d1", heading: null, page: null, text: "teks 1" },
    ]);
    expect(calls[0]!.body).toMatchObject({
      top_k: 20,
      fusion: { type: "rrf" },
      score_by: [
        { type: "dense_vector", fields: ["embedding"], values: [0.5] },
        { type: "text", fields: ["heading", "text"], query: "harga latte" },
      ],
    });
  });

  test("tanpa kata kunci hanya memakai makna; project tanpa file menghasilkan kosong", async () => {
    const store = pineconeVectors(options);
    expect(await store.search(scope, { words: [], vector: [0.5], limit: 20 })).toEqual([]);
    expect(calls.at(-1)!.body.score_by).toHaveLength(1);
    expect(calls.at(-1)!.body.fusion).toBeUndefined();
  });

  test("hapus file dan project aman diulang walau datanya sudah tidak ada", async () => {
    const store = pineconeVectors(options);
    await store.replace(doc, [piece(0)]);
    await store.replace({ ...doc, documentId: "d2" }, [piece(0)]);
    await store.deleteDocument(doc);
    expect([...namespaces.get("p1")!.keys()]).toEqual(["d2:0"]);
    await store.deleteProject(scope);
    expect(namespaces.size).toBe(0);
    await store.deleteProject(scope);
    await store.deleteDocument(doc);
  });

  test("gangguan sementara dicoba lagi, penolakan tidak, dan key tidak ikut tercatat di pesan galat", async () => {
    const store = pineconeVectors(options);
    failures = [{ match: /upsert/, status: 503, times: 2 }];
    await store.replace(doc, [piece(0)]);
    calls = [];
    failures = [{ match: /search/, status: 401, times: 9 }];
    const error = await store.search(scope, { words: [], vector: [1], limit: 1 }).catch((e: Error) => e);
    expect(String(error)).toContain("401");
    expect(String(error)).not.toContain("uji");
    expect(calls).toHaveLength(1);
  });
});

describe("model pencarian", () => {
  const embedder = bgeEmbedder({ baseUrl: `${base}/ai/v1`, apiToken: "token", retryDelayMs: 1 });

  test("bge-m3 dikirim ke Cloudflare dan urutannya mengikuti index", async () => {
    const vectors = await embedder.embed(["a", "bbb"], "document");
    expect(vectors.map((v) => v[0])).toEqual([1, 3]);
    expect(calls[0]).toMatchObject({
      path: "/ai/v1/embeddings",
      headers: { authorization: "Bearer token" },
      body: { model: "@cf/baai/bge-m3", input: ["a", "bbb"] },
    });
  });

  test("balasan yang jumlah atau dimensinya salah ditolak, bukan disimpan", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ data: [{ index: 0, embedding: [1, 2] }] }));
    await expect(embedder.embed(["a"], "query")).rejects.toThrow("1024");
    fetch.mockRestore();
  });

  test("rerank mengembalikan urutan, dan tidak diulang saat jatahnya habis", async () => {
    const reranker = pineconeReranker(options);
    expect(await reranker.rerank("q", ["a", "b", "c"], 2)).toEqual([2, 1]);
    expect(calls[0]!.body).toMatchObject({ model: "bge-reranker-v2-m3", documents: [{ text: "a" }, { text: "b" }, { text: "c" }], top_n: 2 });
    calls = [];
    failures = [{ match: /rerank/, status: 429, times: 9 }];
    await expect(reranker.rerank("q", ["a"], 1)).rejects.toThrow("429");
    expect(calls).toHaveLength(1);
  });
});
