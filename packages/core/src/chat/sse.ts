import type { ChatEvent } from "./engine.ts";

const encoder = new TextEncoder();

const encodeEvent = (event: ChatEvent) => {
  const { type, ...data } = event;
  return encoder.encode(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
};

export const SSE_HEADERS = {
  "content-type": "text/event-stream; charset=utf-8",
  "cache-control": "no-cache, no-transform",
  "x-accel-buffering": "no",
};

/** `first` sudah diambil lebih dulu oleh pemanggil, supaya penolakan bisa dibalas dengan status HTTP biasa. */
export function encodeEvents(first: ChatEvent, rest: AsyncGenerator<ChatEvent>, onCancel: () => void) {
  return new ReadableStream<Uint8Array>({
    start: (controller) => controller.enqueue(encodeEvent(first)),
    async pull(controller) {
      const next = await rest.next();
      if (next.done) controller.close();
      else controller.enqueue(encodeEvent(next.value));
    },
    cancel() {
      onCancel();
      // Generator yang sedang berhenti di yield tidak melihat sinyal abort; ini yang menjalankan blok finally-nya.
      rest.return(undefined).catch((error) => console.error("[chat] gagal mencatat percakapan yang ditinggalkan:", error));
    },
  });
}

/** Kebalikannya, untuk browser. Potongan jaringan bisa terbelah di mana saja, termasuk di tengah satu huruf. */
export async function* decodeEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<ChatEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop()!;
      for (const block of blocks) {
        const type = /^event: ?(.+)$/m.exec(block)?.[1]?.trim();
        const data = /^data: ?(.+)$/m.exec(block)?.[1];
        if (type && data) yield { type, ...JSON.parse(data) } as ChatEvent;
      }
      if (done) return;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}
