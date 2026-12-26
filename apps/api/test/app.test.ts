import { randomUUID } from "node:crypto";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { fakeChatModel, fakeEmbedder, fakeReranker } from "../../../packages/core/src/ai/fake.ts";
import type { ChatModel } from "../../../packages/core/src/ai/types.ts";
import { localVectors } from "../../../packages/core/src/vectors/local.ts";
import { createApiKey, listApiKeys, normalizeOrigin, revokeApiKey, setAllowedOrigins } from "../../../packages/core/src/api-keys.ts";
import { getConversationMessages, listConversations } from "../../../packages/core/src/conversations.ts";
import { apiKey, rateLimit } from "../../../packages/core/src/db/schema/index.ts";
import { PUBLIC_CHAT_PER_VISITOR_DAY } from "../../../packages/core/src/limits.ts";
import { createProject } from "../../../packages/core/src/projects.ts";
import { testDb } from "../../../packages/core/test/helpers.ts";
import { createApp, visitorOf } from "../src/app.ts";

const { db, newWorkspace } = testDb();
const json = (res: Response): Promise<any> => res.json();
const ORIGIN = "https://toko.test";
const widgetFile = join(await mkdtemp(join(tmpdir(), "knobase-")), "widget.js");
await writeFile(widgetFile, "/* widget */");

async function setup({ model = fakeChatModel, monthlyCredits = 100 }: { model?: ChatModel; monthlyCredits?: number } = {}) {
  const ai = { embedder: fakeEmbedder, reranker: fakeReranker, chat: () => model };
  const app = createApp({ db, ai, vectors: localVectors(db), monthlyCredits, trustProxy: true, avatarUrl: (avatar) => `https://aset.test/${avatar}.webp`, widgetFile });
  const ws = await newWorkspace();
  const { id } = await createProject(db, ws, { name: "Toko" });
  await setAllowedOrigins(db, ws, id, [ORIGIN]);
  const pk = await createApiKey(db, ws, id, { kind: "pk", name: "Website" });
  const sk = await createApiKey(db, ws, id, { kind: "sk", name: "Server" });
  const post = (key: string, body: unknown, headers: Record<string, string> = {}, projectId = id) =>
    app.request(`/v1/projects/${projectId}/chat`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
  return { app, ws, id, pk, sk, post };
}

describe("key", () => {
  test("sk_ tersimpan sebagai hash saja, pk_ boleh ditampilkan lagi", async () => {
    const { ws, id, sk, pk } = await setup();
    const rows = await db.select().from(apiKey).where(eq(apiKey.projectId, id));
    expect(JSON.stringify(rows)).not.toContain(sk.secret);
    expect(JSON.stringify(await listApiKeys(db, ws, id))).not.toContain("hash");
    expect(pk.key.display).toBe(pk.secret);
  });

  test("key salah, key project lain, dan key yang dicabut ditolak", async () => {
    const [a, b] = [await setup(), await setup()];
    expect((await a.post("sk_salah", { message: "Halo" })).status).toBe(401);
    expect((await a.post(b.sk.secret, { message: "Halo" })).status).toBe(401);
    expect((await a.app.request(`/v1/projects/${a.id}/chat`, { method: "POST" })).status).toBe(401);
    expect(await revokeApiKey(db, b.ws, a.id, a.sk.key.id)).toBe(false);
    expect(await revokeApiKey(db, a.ws, a.id, a.sk.key.id)).toBe(true);
    expect((await a.post(a.sk.secret, { message: "Halo" })).status).toBe(401);
  });

  test("domain dinormalkan menjadi origin", () => {
    expect(normalizeOrigin(" Toko.com/kontak ")).toBe("https://toko.com");
    expect(normalizeOrigin("localhost:5500")).toBe("http://localhost:5500");
    for (const bad of ["", "*", "https://*.toko.com", "javascript:alert(1)", "ftp://toko.com"]) {
      expect(() => normalizeOrigin(bad)).toThrow("Domain tidak valid");
    }
  });
});

describe("asal permintaan", () => {
  test("pk_ hanya dari domain terdaftar, dan pesan galatnya bisa dibaca browser", async () => {
    const { post, pk } = await setup();
    expect((await post(pk.secret, { message: "Halo" }, { origin: ORIGIN })).status).toBe(200);
    expect((await post(pk.secret, { message: "Halo" })).status).toBe(403);
    const denied = await post(pk.secret, { message: "Halo" }, { origin: "https://jahat.test" });
    expect(denied.status).toBe(403);
    expect(denied.headers.get("access-control-allow-origin")).toBe("https://jahat.test");
    expect((await json(denied)).error.message).toContain("https://jahat.test belum diizinkan");
  });

  test("sk_ ditolak bila dipakai dari browser", async () => {
    const { post, sk } = await setup();
    expect((await post(sk.secret, { message: "Halo" }, { origin: ORIGIN })).status).toBe(403);
  });

  test("preflight dijawab tanpa key", async () => {
    const { app, id } = await setup();
    const res = await app.request(`/v1/projects/${id}/chat`, { method: "OPTIONS", headers: { origin: ORIGIN } });
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-headers")).toContain("authorization");
  });
});

describe("chat", () => {
  test("SSE mengirim delta lalu done", async () => {
    const { post, pk } = await setup();
    const res = await post(pk.secret, { message: "Halo" }, { origin: ORIGIN });
    expect(res.headers.get("content-type")).toContain("text/event-stream");
    const body = await res.text();
    expect(body).toMatch(/^event: delta\ndata: \{"text":"Halo!/);
    expect(body).toMatch(/event: done\ndata: \{"conversationId":"[0-9a-f-]{36}","answered":true\}\n\n$/);
  });

  test("JSON sekali jawab, dan percakapannya muncul di dashboard", async () => {
    const { post, sk, ws, id } = await setup();
    const one = await json(await post(sk.secret, { message: "Halo", stream: false }));
    expect(one).toMatchObject({ answer: "Halo! Silakan tanya apa saja.", answered: true, sources: [] });
    await post(sk.secret, { message: "Berapa harga jet?", stream: false, conversationId: one.conversationId });
    await post(sk.secret, { message: "Halo lagi", stream: false });

    const all = await listConversations(db, ws, id);
    expect(all.rows).toHaveLength(2);
    expect(all.rows[1]).toMatchObject({ id: one.conversationId, firstQuestion: "Halo", messageCount: 4, unanswered: 1, channel: "api" });
    expect((await listConversations(db, ws, id, { unansweredOnly: true })).rows.map((r) => r.id)).toEqual([one.conversationId]);
    expect(await getConversationMessages(db, ws, id, one.conversationId)).toHaveLength(4);
    expect(await getConversationMessages(db, await newWorkspace(), id, one.conversationId)).toEqual([]);
  });

  test("isi permintaan yang salah dijelaskan", async () => {
    const { post, sk } = await setup();
    for (const body of ["bukan json", {}, { message: 5 }, { message: "  " }, { message: "x".repeat(2001) }]) {
      expect((await post(sk.secret, body)).status).toBe(400);
    }
    expect((await post(sk.secret, { message: "x".repeat(40_000) })).status).toBe(413);
    expect((await post(sk.secret, { message: "Halo", conversationId: randomUUID() })).status).toBe(404);
  });

  test("kuota habis dan galat provider memakai status yang tepat tanpa detail internal", async () => {
    const poor = await setup({ monthlyCredits: 1 });
    await (await poor.post(poor.sk.secret, { message: "Halo" })).text();
    expect((await poor.post(poor.sk.secret, { message: "Halo" })).status).toBe(429);

    const broken = await setup({
      model: {
        async *stream() {
          throw new Error("sk-ant-rahasia");
        },
      },
    });
    const res = await broken.post(broken.sk.secret, { message: "Halo" });
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain("rahasia");
  });

  test("batas per menit berlaku per pengunjung", async () => {
    const { post, pk } = await setup();
    const from = (ip: string) => post(pk.secret, { message: " " }, { origin: ORIGIN, "x-forwarded-for": `9.9.9.9, ${ip}` });
    const results = await Promise.all(Array.from({ length: 25 }, () => from("1.1.1.1")));
    // Bisa melintasi pergantian menit, jadi jumlah persisnya tidak dipatok.
    const limited = results.filter((r) => r.status === 429);
    expect(limited.length).toBeGreaterThan(0);
    expect(Number(limited[0]!.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await from("2.2.2.2")).status).toBe(400);
  });

  test("alamat IPv6 dalam satu blok /64 dihitung sebagai satu pengunjung", () => {
    expect(visitorOf("2001:db8:0:1::5")).toBe(visitorOf("2001:DB8:0000:0001:aaaa:bbbb:cccc:dddd"));
    expect(visitorOf("2001:db8:0:1::5")).not.toBe(visitorOf("2001:db8:0:2::5"));
    expect(visitorOf("::1")).toBe("0:0:0:0::/64");
    expect(["1.2.3.4", "::ffff:1.2.3.4", "unknown"].map(visitorOf)).toEqual(["1.2.3.4", "::ffff:1.2.3.4", "unknown"]);
  });

  test("satu pengunjung tidak bisa menghabiskan jatah harian seluruh project", async () => {
    const { post, pk, id } = await setup();
    const windowStart = new Date(Math.floor(Date.now() / 86_400_000) * 86_400_000);
    await db.insert(rateLimit).values({ key: `chat-day:${id}:3.3.3.3`, windowStart, count: PUBLIC_CHAT_PER_VISITOR_DAY });
    const from = (ip: string) => post(pk.secret, { message: "Halo" }, { origin: ORIGIN, "x-forwarded-for": ip });
    expect((await from("3.3.3.3")).status).toBe(429);
    expect((await from("4.4.4.4")).status).toBe(200);
  });
});

test("konfigurasi widget tidak membocorkan instruksi pemilik", async () => {
  const { app, id, pk } = await setup();
  const res = await app.request(`/v1/projects/${id}/widget-config`, {
    headers: { authorization: `Bearer ${pk.secret}`, origin: ORIGIN },
  });
  const config = await json(res);
  expect(Object.keys(config).sort()).toEqual(["accentColor", "avatarUrl", "botName", "greeting", "suggestions"]);
  expect(config.avatarUrl).toBe("https://aset.test/robot-1.webp");
  expect((await app.request("/widget.js")).headers.get("content-type")).toContain("javascript");
});
