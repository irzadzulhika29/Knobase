import { describe, expect, it } from "vitest";
import type { ChatEvent } from "../src/chat/engine.ts";
import { parseMarkdown } from "../src/chat/markdown.ts";
import { decodeEvents, encodeEvents } from "../src/chat/sse.ts";

const EVENTS: ChatEvent[] = [
  { type: "delta", text: "Harga kopi é\n\nRp50.000 ☕" },
  { type: "sources", sources: [{ n: 1, documentName: "menu.pdf", heading: null, page: 2 }] },
  { type: "done", conversationId: "c1", answered: true },
];

async function* generate(events: ChatEvent[]) {
  yield* events;
}
async function collect(stream: ReadableStream<Uint8Array>) {
  const out: ChatEvent[] = [];
  for await (const event of decodeEvents(stream)) out.push(event);
  return out;
}

describe("SSE", () => {
  it("menyusun ulang event walau dikirim satu byte demi satu byte", async () => {
    const bytes = new Uint8Array(await new Response(encodeEvents(EVENTS[0]!, generate(EVENTS.slice(1)), () => {})).arrayBuffer());
    const drip = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
        controller.close();
      },
    });
    expect(await collect(drip)).toEqual(EVENTS);
  });

  it("menerima akhir baris CRLF dan mengabaikan komentar", async () => {
    const body = new Response(': ping\r\n\r\nevent: delta\r\ndata: {"text":"ok"}\r\n\r\n').body!;
    expect(await collect(body)).toEqual([{ type: "delta", text: "ok" }]);
  });

  it("menghentikan sumber saat pembaca berhenti di tengah", async () => {
    let cancelled = false;
    async function* endless(): AsyncGenerator<ChatEvent> {
      while (true) yield { type: "delta", text: "x" };
    }
    for await (const _ of decodeEvents(encodeEvents(EVENTS[0]!, endless(), () => (cancelled = true)))) break;
    expect(cancelled).toBe(true);
  });
});

describe("parseMarkdown", () => {
  it("memisahkan paragraf, daftar, dan kutipan", () => {
    expect(parseMarkdown("Ada **dua** pilihan [1]:\n- Arabika\n- Robusta [2]\n\nMau yang mana?")).toEqual([
      {
        type: "paragraph",
        children: [
          { type: "text", text: "Ada " },
          { type: "strong", children: [{ type: "text", text: "dua" }] },
          { type: "text", text: " pilihan " },
          { type: "cite", n: 1 },
          { type: "text", text: ":" },
        ],
      },
      {
        type: "list",
        ordered: false,
        start: 1,
        items: [[{ type: "text", text: "Arabika" }], [{ type: "text", text: "Robusta " }, { type: "cite", n: 2 }]],
      },
      { type: "paragraph", children: [{ type: "text", text: "Mau yang mana?" }] },
    ]);
  });

  it("mempertahankan nomor daftar berurutan", () => {
    expect(parseMarkdown("3. Bayar\n4. Kirim")).toMatchObject([{ type: "list", ordered: true, start: 3 }]);
  });

  it("menampilkan HTML sebagai teks", () => {
    const html = '<img src=x onerror="alert(1)">';
    expect(parseMarkdown(html)).toEqual([{ type: "paragraph", children: [{ type: "text", text: html }] }]);
  });

  it("hanya mengaktifkan tautan yang aman", () => {
    const link = (source: string) => parseMarkdown(source)[0];
    expect(link("[beli](https://toko.test/a)")).toMatchObject({ children: [{ type: "link", href: "https://toko.test/a" }] });
    expect(link("Buka https://toko.test/a.")).toMatchObject({
      children: [{ type: "text" }, { type: "link", href: "https://toko.test/a" }, { type: "text", text: "." }],
    });
    for (const bad of ["[x](javascript:alert)", "[x](data:text/html,hai)", "[x](/lokal)"]) {
      expect(link(bad)).toEqual({ type: "paragraph", children: [{ type: "text", text: bad }] });
    }
  });

  it("tidak mengubah tanda bintang biasa", () => {
    expect(parseMarkdown("Ukuran 3*4*5 cm")).toEqual([{ type: "paragraph", children: [{ type: "text", text: "Ukuran 3*4*5 cm" }] }]);
  });
});
