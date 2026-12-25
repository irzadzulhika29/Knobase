import { createServer } from "node:http";
import { afterAll, expect, test } from "vitest";
import { chatIsSimulated, findModel, isAvailable, MODEL_CATALOG } from "../src/ai/catalog.ts";
import { createAi } from "../src/ai/index.ts";
import { parseEnv } from "../src/env.ts";

let call: { path: string; auth?: string; body: any } | undefined;
const server = createServer(async (req, res) => {
  let raw = "";
  for await (const part of req) raw += part;
  call = { path: req.url!, auth: req.headers.authorization, body: JSON.parse(raw) };
  res.writeHead(200, { "content-type": "text/event-stream" });
  const send = (value: object) => res.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: "m", ...value })}\n\n`);
  send({ choices: [{ index: 0, delta: { role: "assistant", content: "Buka " } }] });
  send({ choices: [{ index: 0, delta: { content: "jam 8." } }] });
  send({ choices: [{ index: 0, delta: {}, finish_reason: "stop" }] });
  send({ choices: [], usage: { prompt_tokens: 12, completion_tokens: 5, total_tokens: 17 } });
  res.end("data: [DONE]\n\n");
});
await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
afterAll(() => void server.close());

const env = (extra: Record<string, string>) =>
  parseEnv({ DATABASE_URL: "postgres://a:b@localhost:5433/x", BETTER_AUTH_SECRET: "x".repeat(32), ...extra });
const sumopod = { SUMOPOD_API_KEY: "sk-uji", SUMOPOD_BASE_URL: `http://127.0.0.1:${(server.address() as { port: number }).port}/v1` };

test("satu key Sumopod mengaktifkan semua model yang tersedia di sana, dan hanya itu", () => {
  const only = env(sumopod);
  expect(chatIsSimulated(only)).toBe(false);
  const inactive = MODEL_CATALOG.filter((m) => !isAvailable(only, m)).map((m) => m.id);
  expect(inactive).toEqual(["claude-sonnet-5-6"]);
  expect(() => createAi(only).chat("claude-sonnet-5-6")).toThrow("belum aktif");
});

test("kredit sebanding dengan harga normal, dan tiap model hanya tercatat sekali", () => {
  const credits = (id: string) => findModel(id)!.credits;
  expect(["claude-haiku-5-5", "claude-sonnet-5-6", "gemini-3.5-flash-lite", "deepseek-v4.1-flash:fast", "gpt-4.1-mini", "gemini-3.8-flash", "seed-2-0-pro"].map(credits)).toEqual([1, 20, 4, 3, 4, 8, 5]);
  for (const key of ["id", "label"] as const) expect(new Set(MODEL_CATALOG.map((m) => m[key])).size).toBe(MODEL_CATALOG.length);
});

test("model yang hanya ada di Sumopod tidak aktif lewat key langsung", () => {
  const direct = env({ ANTHROPIC_API_KEY: "a" });
  expect(isAvailable(direct, findModel("claude-sonnet-5-6")!)).toBe(true);
  expect(isAvailable(direct, findModel("claude-sonnet-5-5")!)).toBe(false);
});

test("jawaban mengalir lewat Sumopod dengan nama model versi mereka", async () => {
  const parts = [];
  const model = createAi(env(sumopod)).chat("gemini-3.5-flash-lite");
  for await (const part of model.stream({ system: "Jawab dari sumber.", messages: [{ role: "user", content: "Buka jam berapa?" }] })) parts.push(part);
  expect(parts).toEqual([
    { type: "text", text: "Buka " },
    { type: "text", text: "jam 8." },
    { type: "usage", inputTokens: 12, outputTokens: 5 },
  ]);
  expect(call).toMatchObject({
    path: "/v1/chat/completions",
    auth: "Bearer sk-uji",
    body: { model: "gemini/gemini-3.5-flash-lite", stream: true },
  });
  expect(JSON.stringify(call!.body.messages)).toContain("Jawab dari sumber.");
});
