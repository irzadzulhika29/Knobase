import { readFile } from "node:fs/promises";
import { type ApiKeyKind, verifyApiKey } from "@knobase/core/api-keys";
import type { Ai } from "@knobase/core/ai/types";
import type { AvatarId } from "@knobase/core/avatars";
import { chat, type ChatErrorCode } from "@knobase/core/chat/engine";
import { encodeEvents, SSE_HEADERS } from "@knobase/core/chat/sse";
import type { Db } from "@knobase/core/db/client";
import type { MessageSource } from "@knobase/core/db/schema/index";
import { CHAT_PER_MINUTE, PUBLIC_CHAT_PER_DAY, PUBLIC_CHAT_PER_VISITOR_DAY } from "@knobase/core/limits";
import { getPersona } from "@knobase/core/personas";
import { getProject } from "@knobase/core/projects";
import { hitRateLimit } from "@knobase/core/rate-limit";
import type { VectorStore } from "@knobase/core/vectors/types";
import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";

export type ApiDeps = {
  db: Db;
  ai: Ai;
  vectors: VectorStore;
  monthlyCredits: number;
  trustProxy: boolean;
  avatarUrl: (id: AvatarId) => string;
  /** Kosong bila `widget.js` disajikan di luar aplikasi ini. */
  widgetFile?: string;
};

type Access = { keyId: string; kind: ApiKeyKind; workspaceId: string; projectId: string };
type Variables = { access: Access };

const STATUS: Record<ChatErrorCode, 400 | 404 | 429 | 502 | 503> = {
  invalid_message: 400,
  not_found: 404,
  quota_exceeded: 429,
  model_unavailable: 503,
  provider_error: 502,
};

const chatBody = z.object({
  message: z.string(),
  conversationId: z.string().optional(),
  stream: z.boolean().default(true),
});

/** Satu pelanggan internet biasanya memegang satu blok /64 IPv6, jadi alamat di dalamnya dihitung sebagai satu pengunjung. */
export function visitorOf(ip: string): string {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [left = "", right] = ip.toLowerCase().split("::");
  const head = left ? left.split(":") : [];
  const tail = right ? right.split(":") : [];
  const groups = right === undefined ? head : [...head, ...Array<string>(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail];
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

export function createApp(deps: ApiDeps) {
  const { db } = deps;
  const app = new Hono<{ Variables: Variables }>();

  const error = (c: Context, status: 400 | 401 | 403 | 404 | 413 | 429 | 500 | 502 | 503, code: string, message: string) =>
    c.json({ error: { code, message } }, status);

  const clientIp = (c: Context): string => {
    // Entri terakhir ditulis oleh proxy kita sendiri; sisanya bisa dikarang pengirim.
    const forwarded = deps.trustProxy ? c.req.header("x-forwarded-for")?.split(",").at(-1)?.trim() : undefined;
    return visitorOf(forwarded || c.env?.incoming?.socket?.remoteAddress || "unknown");
  };

  app.onError((err, c) => {
    console.error("[api]", err);
    return error(c, 500, "internal_error", "Terjadi kesalahan di server.");
  });
  app.notFound((c) => error(c, 404, "not_found", "Alamat ini tidak ada."));

  app.get("/health", (c) => c.json({ ok: true }));

  app.get("/widget.js", async (c) => {
    const body = deps.widgetFile && (await readFile(deps.widgetFile, "utf8").catch(() => null));
    if (!body) return error(c, 503, "widget_missing", 'Widget belum dibangun. Jalankan "npm run build -w @knobase/widget".');
    return c.body(body, 200, {
      "content-type": "text/javascript; charset=utf-8",
      "cache-control": "public, max-age=300",
      "access-control-allow-origin": "*",
      "cross-origin-resource-policy": "cross-origin",
    });
  });

  // Tidak ada cookie yang dipakai, jadi membalas origin peminta aman. Izin sebenarnya diperiksa lewat key di bawah.
  app.use("/v1/*", async (c, next) => {
    const origin = c.req.header("origin");
    if (origin) {
      c.header("access-control-allow-origin", origin);
      c.header("access-control-expose-headers", "retry-after");
    }
    c.header("vary", "origin");
    if (c.req.method === "OPTIONS") {
      c.header("access-control-allow-methods", "GET, POST");
      c.header("access-control-allow-headers", "authorization, content-type");
      c.header("access-control-max-age", "600");
      return c.body(null, 204);
    }
    await next();
  });

  app.use("/v1/projects/:projectId/*", async (c, next) => {
    const secret = /^Bearer\s+(\S+)$/i.exec(c.req.header("authorization") ?? "")?.[1];
    const access = secret ? await verifyApiKey(db, c.req.param("projectId"), secret) : null;
    if (!access) return error(c, 401, "invalid_key", "API key tidak ada, salah, atau sudah dicabut.");

    const origin = c.req.header("origin");
    if (access.kind === "sk" && origin) {
      return error(c, 403, "secret_key_in_browser", "Key sk_ hanya untuk server. Gunakan key pk_ di browser.");
    }
    if (access.kind === "pk" && (!origin || !access.allowedOrigins.includes(origin))) {
      return error(c, 403, "origin_not_allowed", `Domain ${origin ?? "ini"} belum diizinkan. Tambahkan di dashboard Knobase.`);
    }
    c.set("access", access);
    await next();
  });

  app.get("/v1/projects/:projectId/widget-config", async (c) => {
    const { workspaceId, projectId } = c.get("access");
    const [project, persona] = await Promise.all([
      getProject(db, workspaceId, projectId),
      getPersona(db, workspaceId, projectId),
    ]);
    if (!project || !persona) return error(c, 404, "not_found", "Chatbot tidak ditemukan.");
    const { botName, avatar, greeting, suggestions } = persona;
    return c.json({ botName, avatarUrl: deps.avatarUrl(avatar), greeting, suggestions, accentColor: project.accentColor });
  });

  app.post(
    "/v1/projects/:projectId/chat",
    bodyLimit({ maxSize: 32 * 1024, onError: (c) => error(c, 413, "too_large", "Isi permintaan terlalu besar.") }),
    async (c) => {
      const { keyId, kind, workspaceId, projectId } = c.get("access");
      const limits = [
        hitRateLimit(db, `chat:${keyId}:${kind === "pk" ? clientIp(c) : "server"}`, { limit: CHAT_PER_MINUTE[kind], windowSec: 60 }),
      ];
      if (kind === "pk") {
        limits.push(
          hitRateLimit(db, `chat-day:${projectId}`, { limit: PUBLIC_CHAT_PER_DAY, windowSec: 86_400 }),
          hitRateLimit(db, `chat-day:${projectId}:${clientIp(c)}`, { limit: PUBLIC_CHAT_PER_VISITOR_DAY, windowSec: 86_400 }),
        );
      }
      const blocked = (await Promise.all(limits)).find((l) => !l.ok);
      if (blocked) {
        c.header("retry-after", String(blocked.retryAfter));
        return error(c, 429, "rate_limited", "Terlalu banyak pesan. Coba lagi sebentar lagi.");
      }

      const body = chatBody.safeParse(await c.req.json().catch(() => null));
      if (!body.success) {
        return error(c, 400, "invalid_body", 'Kirim JSON dengan "message" berupa teks.');
      }

      const abort = new AbortController();
      c.req.raw.signal.addEventListener("abort", () => abort.abort(), { once: true });
      const events = chat(deps, {
        workspaceId,
        projectId,
        channel: kind === "pk" ? "web" : "api",
        message: body.data.message,
        conversationId: body.data.conversationId,
        visitor: kind === "pk" ? clientIp(c) : undefined,
        signal: abort.signal,
      });

      // Penolakan sebelum jawaban dimulai dikirim sebagai status HTTP yang sesuai, bukan 200.
      const first = await events.next();
      if (first.done) return c.body(null, 204);
      if (first.value.type === "error") return error(c, STATUS[first.value.code], first.value.code, first.value.message);

      if (!body.data.stream) {
        let answer = first.value.type === "delta" ? first.value.text : "";
        let sources: MessageSource[] = [];
        for await (const event of events) {
          if (event.type === "delta") answer += event.text;
          else if (event.type === "sources") sources = event.sources;
          else if (event.type === "error") return error(c, STATUS[event.code], event.code, event.message);
          else return c.json({ conversationId: event.conversationId, answer, answered: event.answered, sources });
        }
        return error(c, 502, "provider_error", "Jawaban terputus.");
      }

      return c.body(encodeEvents(first.value, events, () => abort.abort()), 200, SSE_HEADERS);
    },
  );

  return app;
}
