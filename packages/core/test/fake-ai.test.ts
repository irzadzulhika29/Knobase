import { expect, it } from "vitest";
import { fakeChatModel } from "../src/ai/fake.ts";
import { buildPrompt } from "../src/chat/prompt.ts";

const persona = { botName: "Bot", instructions: "", tone: "ramah", answerLength: "ringkas", language: "ikuti" } as const;

async function answer(question: string, chunks: { heading: string | null; text: string }[]) {
  const system = buildPrompt({ persona, chunks: chunks.map((c) => ({ ...c, page: null, documentName: "faq.md" })) });
  let text = "";
  for await (const part of fakeChatModel.stream({ system, messages: [{ role: "user", content: question }] })) {
    if (part.type === "text") text += part.text;
  }
  return text;
}

it("mode simulasi membaca sumber dengan judul bertingkat", async () => {
  const chunks = [{ heading: "FAQ > Hewan", text: "Kucing boleh dibawa ke teras. Hewan harus memakai tali." }];
  expect(await answer("Boleh bawa kucing?", chunks)).toBe("Kucing boleh dibawa ke teras. [1]");
});

it("mode simulasi mengutamakan kalimat utuh daripada judul", async () => {
  const chunks = [{ heading: null, text: "KARTU ANGGOTA\nKartu anggota memberi 1 poin per belanja." }];
  expect(await answer("Apa itu kartu anggota?", chunks)).toBe("Kartu anggota memberi 1 poin per belanja. [1]");
});

const FAQ = [
  { heading: "FAQ > Pembayaran", text: "Kedai menerima tunai, QRIS, dan kartu debit." },
  { heading: "FAQ > Libur", text: "Kedai tutup pada 1 Januari dan dua hari pertama Idulfitri." },
  { heading: "FAQ > Hewan", text: "Anjing dan kucing boleh dibawa ke area teras, tetapi tidak ke dalam ruangan." },
];

it("mode simulasi mengutamakan kata yang langka dan mengenali imbuhan", async () => {
  expect(await answer("Boleh bawa kucing ke kedai?", FAQ)).toContain("teras");
});

it("mode simulasi mengaku tidak tahu bila kecocokannya lemah", async () => {
  expect(await answer("Siapa presiden pertama Indonesia?", FAQ)).toBe("[[NO_ANSWER]]");
});
