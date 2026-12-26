import type { ChatEvent } from "@knobase/core/chat/engine";
import { encodeEvents } from "@knobase/core/chat/sse";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import "../src/index.ts";

const CONFIG = { botName: "Sari", avatarUrl: "https://aset.test/robot-2.webp", greeting: "Halo!", suggestions: ["Jam buka?"], accentColor: "#26368B" };
const ANSWER: ChatEvent[] = [
  { type: "delta", text: "Buka **07.00** [1]" },
  { type: "sources", sources: [{ n: 1, documentName: "faq.md", heading: null, page: null }] },
  { type: "done", conversationId: "c1", answered: true },
];

let replies: (() => Response)[];
let requests: { url: string; body: unknown }[];

const sse = (events: ChatEvent[]) => () => {
  async function* rest() {
    yield* events.slice(1);
  }
  return new Response(encodeEvents(events[0]!, rest(), () => {}));
};
const failure = (status: number, code: string, message: string) => () => Response.json({ error: { code, message } }, { status });

beforeEach(() => {
  replies = [];
  requests = [];
  localStorage.clear();
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/widget-config")) return Response.json(CONFIG);
    requests.push({ url, body: JSON.parse(String(init.body)) });
    return replies.shift()!();
  });
});
afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

const DAY = 86_400_000;
const remember = ({ conversationId = "c1", text = "Hai", age = 0 }) =>
  localStorage.setItem("knobase:p1", JSON.stringify({ conversationId, turns: [{ role: "user", text }], savedAt: Date.now() - age }));

async function mount() {
  const element = document.createElement("knobase-chat");
  element.setAttribute("project-id", "p1");
  element.setAttribute("publishable-key", "pk_x");
  element.setAttribute("api-url", "https://api.test/");
  document.body.append(element);
  const root = await vi.waitUntil(() => element.shadowRoot?.querySelector(".launcher") && element.shadowRoot);
  const $ = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const ask = async (text: string) => {
    const input = $<HTMLTextAreaElement>("textarea");
    input.value = text;
    input.dispatchEvent(new Event("input"));
    $("form").dispatchEvent(new Event("submit", { cancelable: true }));
    await vi.waitUntil(() => $(".log").getAttribute("aria-busy") === "false");
  };
  return { element, root, $, ask };
}

it("menampilkan jawaban, sumber, lalu melanjutkan percakapan yang sama", async () => {
  const { $, ask } = await mount();
  replies = [sse(ANSWER), sse(ANSWER)];
  await ask("Jam buka?");
  expect($(".bot:last-child strong").textContent).toBe("07.00");
  expect($("details li").textContent).toBe("1. faq.md");
  expect($(".suggestions")).toBeNull();
  await ask("Kalau Minggu?");
  expect(requests).toEqual([
    { url: "https://api.test/v1/projects/p1/chat", body: { message: "Jam buka?" } },
    { url: "https://api.test/v1/projects/p1/chat", body: { message: "Kalau Minggu?", conversationId: "c1" } },
  ]);
});

it("memulihkan percakapan setelah pindah halaman", async () => {
  const first = await mount();
  replies = [sse(ANSWER)];
  await first.ask("Jam buka?");
  first.element.remove();
  const second = await mount();
  expect([...second.root.querySelectorAll(".bubble")].map((b) => b.className)).toEqual(["bubble bot", "bubble user", "bubble bot"]);
});

it("mengingat pengunjung selama 7 hari sejak pesan terakhir, lalu menghapusnya", async () => {
  remember({ age: 6 * DAY });
  const back = await mount();
  replies = [sse(ANSWER)];
  await back.ask("Kalau Minggu?");
  expect(requests[0]!.body).toEqual({ message: "Kalau Minggu?", conversationId: "c1" });
  expect(Date.now() - JSON.parse(localStorage.getItem("knobase:p1")!).savedAt).toBeLessThan(DAY);
  back.element.remove();

  remember({ age: 8 * DAY });
  const late = await mount();
  expect(late.root.querySelectorAll(".bubble")).toHaveLength(1);
  expect(localStorage.getItem("knobase:p1")).toBeNull();
});

it("percakapan baru menghapus yang tersimpan di browser", async () => {
  remember({});
  const { $, root } = await mount();
  $('[aria-label="Mulai percakapan baru"]').click();
  expect(root.querySelectorAll(".bubble")).toHaveLength(1);
  expect(localStorage.getItem("knobase:p1")).toBeNull();
});

it("mengikuti percakapan di tab lain, dan tidak menimpanya saat tab ini ditutup", async () => {
  remember({ conversationId: "lama" });
  const { root, ask } = await mount();
  remember({ conversationId: "baru", text: "Dari tab lain" });
  const newer = localStorage.getItem("knobase:p1");
  window.dispatchEvent(new Event("pagehide"));
  expect(localStorage.getItem("knobase:p1")).toBe(newer);
  window.dispatchEvent(new StorageEvent("storage", { key: "knobase:p1" }));
  expect([...root.querySelectorAll(".user")].map((b) => b.textContent)).toEqual(["Dari tab lain"]);
  replies = [sse(ANSWER)];
  await ask("Lanjut");
  expect(requests[0]!.body).toMatchObject({ conversationId: "baru" });
});

it("tidak kehilangan pertanyaan dan jawaban separuh jalan saat halaman ditinggalkan", async () => {
  const first = await mount();
  async function* stuck(): AsyncGenerator<ChatEvent> {
    await new Promise(() => {});
  }
  replies = [() => new Response(encodeEvents({ type: "delta", text: "Kami buka" }, stuck(), () => {}))];
  void first.ask("Jam buka?");
  await vi.waitUntil(() => [...first.root.querySelectorAll(".bot")].at(-1)?.textContent === "Kami buka");
  window.dispatchEvent(new Event("pagehide"));
  first.element.remove();
  const second = await mount();
  expect([...second.root.querySelectorAll(".bubble")].map((b) => b.textContent)).toEqual(["Halo!", "Jam buka?", "Kami buka"]);
});

it("memulai percakapan baru bila yang lama sudah dihapus pemiliknya", async () => {
  remember({ conversationId: "hilang" });
  const { $, ask } = await mount();
  replies = [failure(404, "not_found", "Percakapan tidak ditemukan."), sse(ANSWER)];
  await ask("Jam buka?");
  expect(requests.map((r) => (r.body as { conversationId?: string }).conversationId)).toEqual(["hilang", undefined]);
  expect($(".error")).toBeNull();
});

it("menampilkan alasan saat server menolak", async () => {
  const { $, ask } = await mount();
  replies = [failure(429, "rate_limited", "Terlalu banyak pesan.")];
  await ask("Halo");
  expect($(".error").textContent).toBe("Terlalu banyak pesan.");
  expect($(".bot:last-child .waiting")).toBeNull();
});

it("mempertahankan bagian jawaban yang sudah tampil saat provider gagal di tengah", async () => {
  const { $, root, ask } = await mount();
  replies = [sse([{ type: "delta", text: "Kami buka" }, { type: "error", code: "provider_error", message: "Jawaban gagal dibuat." }])];
  await ask("Jam buka?");
  expect([...root.querySelectorAll(".bot")].at(-1)!.textContent).toBe("Kami buka");
  expect($(".error").textContent).toBe("Jawaban gagal dibuat.");
});

it("membuka, menutup dengan Escape, dan mengembalikan fokus ke tombol", async () => {
  const { $, root } = await mount();
  $(".launcher").click();
  expect($<HTMLDialogElement>("dialog").open).toBe(true);
  expect($(".launcher").getAttribute("aria-expanded")).toBe("true");
  $("dialog").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  expect($<HTMLDialogElement>("dialog").open).toBe(false);
  await vi.waitUntil(() => $(".launcher").getAttribute("aria-expanded") === "false");
  expect(root.activeElement).toBe($(".launcher"));
});

it("tidak menampilkan tombol bila domain belum diizinkan", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async () => failure(403, "origin_not_allowed", "Domain ini belum diizinkan.")());
  const element = document.createElement("knobase-chat");
  for (const name of ["project-id", "publishable-key", "api-url"]) element.setAttribute(name, "https://x.test");
  document.body.append(element);
  await vi.waitUntil(() => log.mock.calls.length > 0);
  expect(element.shadowRoot).toBeNull();
  expect(log.mock.calls[0]![0]).toContain("Domain ini belum diizinkan");
});

it("menampilkan avatar di kepala chat, dan tetap menampilkan nama bila gambarnya diblokir", async () => {
  const { $ } = await mount();
  expect($<HTMLImageElement>("header img").src).toBe(CONFIG.avatarUrl);
  $("header img").dispatchEvent(new Event("error"));
  expect($("header img")).toBeNull();
  expect($("header h2").textContent).toBe("Sari");
});
