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
