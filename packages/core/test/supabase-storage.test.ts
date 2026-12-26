import { createServer } from "node:http";
import { afterAll, beforeEach, expect, test } from "vitest";
import { ASSETS_BUCKET } from "../src/avatars.ts";
import { createSupabaseStore, ensureBucket, publishAvatar, STORAGE_BUCKET } from "../src/storage.ts";

/** Tiruan kecil Supabase Storage. */
const files = new Map<string, Buffer>();
let bucket: Record<string, unknown> | null = null;
let headers: Record<string, unknown>[] = [];
let broken = false;

const server = createServer(async (req, res) => {
  const parts: Buffer[] = [];
  for await (const part of req) parts.push(part);
  const raw = Buffer.concat(parts);
  headers.push(req.headers);
  const send = (status: number, value: unknown) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(value));
  };
  if (broken) return send(500, { statusCode: "500", error: "Internal", message: "mati" });
  const path = decodeURIComponent(new URL(req.url!, "http://x").pathname).replace("/storage/v1", "");
  if (path.startsWith("/bucket")) {
    if (req.method === "GET") return bucket ? send(200, bucket) : send(400, { statusCode: "404", error: "Bucket not found", message: "Bucket not found" });
    bucket = { ...bucket, ...JSON.parse(raw.toString()) };
    return send(200, { name: "knobase-files", message: "ok" });
  }
  if (path === "/object/list/knobase-files") {
    const { prefix, limit } = JSON.parse(raw.toString());
    const names = [...files.keys()].filter((k) => k.startsWith(`${prefix}/`)).map((k) => ({ id: k, name: k.slice(prefix.length + 1) }));
    return send(200, names.slice(0, limit));
  }
  if (req.method === "DELETE") {
    const { prefixes } = JSON.parse(raw.toString());
    return send(200, prefixes.filter((p: string) => files.delete(p)).map((name: string) => ({ name })));
  }
  if (path.startsWith("/object/upload/sign/")) return send(200, { url: `${path}?token=token-uji` });
  const key = path.replace(/^\/object\/(authenticated\/)?knobase-files\//, "");
  if (req.method === "POST") {
    files.set(key, raw);
    return send(200, { Id: key, Key: `knobase-files/${key}` });
  }
  const file = files.get(key);
  if (!file) return send(400, { statusCode: "404", error: "not_found", message: "Object not found" });
  res.writeHead(200, { "content-type": "application/octet-stream" });
  res.end(file);
});
await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
afterAll(() => void server.close());
const options = { url: `http://127.0.0.1:${(server.address() as { port: number }).port}`, secretKey: "sb_secret_uji" };
const store = createSupabaseStore(options);
const bytes = new Uint8Array([0, 255, 37, 80, 68, 70]);

beforeEach(() => {
  files.clear();
  bucket = null;
  headers = [];
  broken = false;
});

test("file tersimpan utuh, bisa dibaca lagi, dan dihapus", async () => {
  await store.put("ws/p1/a", bytes);
  expect(await store.get("ws/p1/a")).toEqual(bytes);
  expect(headers[0]).toMatchObject({ apikey: "sb_secret_uji" });
  await store.delete("ws/p1/a");
  await store.delete("ws/p1/a");
  await expect(store.get("ws/p1/a")).rejects.toThrow("Supabase Storage");
});

test("hapus project membuang semua filenya saja, juga yang lebih dari satu halaman", async () => {
  for (let i = 0; i < 1005; i++) files.set(`ws/p1/${i}`, Buffer.from("x"));
  files.set("ws/p10/lain", Buffer.from("x"));
  await store.delete("ws/p1");
  expect([...files.keys()]).toEqual(["ws/p10/lain"]);
});

test("gangguan dilempar supaya job mencoba lagi, bukan dianggap berhasil", async () => {
  broken = true;
  await expect(store.put("ws/p1/a", bytes)).rejects.toThrow("mati");
  await expect(store.get("ws/p1/a")).rejects.toThrow();
  await expect(store.delete("ws/p1/a")).rejects.toThrow("mati");
});

test("bucket dibuat privat dengan batas 20 MB, dan bucket publik ditolak", async () => {
  expect(await ensureBucket(options, STORAGE_BUCKET)).toBe("dibuat");
  expect(bucket).toMatchObject({ public: false, file_size_limit: 20 * 1024 * 1024 });
  expect(await ensureBucket(options, STORAGE_BUCKET)).toBe("sudah ada");
  bucket!.public = true;
  await expect(ensureBucket(options, STORAGE_BUCKET)).rejects.toThrow("bersifat publik");
});

test("bucket avatar publik, hanya menerima WebP, dan terpisah dari file pengguna", async () => {
  expect(await ensureBucket(options, ASSETS_BUCKET)).toBe("dibuat");
  expect(bucket).toMatchObject({ id: "knobase-assets", public: true, allowed_mime_types: ["image/webp"] });
  await publishAvatar(options, "robot-2", bytes);
  expect([...files.keys()]).toEqual(["/object/knobase-assets/avatar/robot-2.webp"]);
  bucket!.public = false;
  await expect(ensureBucket(options, ASSETS_BUCKET)).rejects.toThrow("bersifat privat");
});

test("alamat unggah hanya berlaku untuk satu file dan tidak membawa key rahasia", async () => {
  const url = await store.uploadUrl!("ws/p1/a");
  expect(url).toContain("/object/upload/sign/knobase-files/ws/p1/a?token=token-uji");
  expect(url).not.toContain("sb_secret");
});
