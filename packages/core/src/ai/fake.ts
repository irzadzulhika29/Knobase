import { EMBEDDING_DIM } from "../db/schema/app.ts";
import type { ChatModel, Embedder, Reranker } from "./types.ts";
import { keywords } from "./words.ts";

/** Implementasi simulasi: deterministik, tanpa jaringan, berbasis kecocokan kata. */

/** Pemotong imbuhan kasar, cukup supaya "dibawa" bertemu "bawa". */
function stem(word: string): string {
  let out = word.replace(/(?<=.{4})(nya|lah|kah|kan|an)$/, "");
  out = out.replace(/^(di|ber|ter|meng|mem|men|me|peng|pem|pen)(?=.{4})/, "");
  return out;
}
const stems = (text: string) => keywords(text).map(stem);

function hash(word: string): number {
  let h = 2166136261;
  for (let i = 0; i < word.length; i++) h = Math.imul(h ^ word.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const fakeEmbedder: Embedder = {
  model: "simulasi-kata-2",
  async embed(texts) {
    return texts.map((text) => {
      const vector = new Array<number>(EMBEDDING_DIM).fill(0);
      for (const word of stems(text)) vector[hash(word) % EMBEDDING_DIM]! += 1;
      const norm = Math.hypot(...vector);
      // pgvector tidak bisa menghitung jarak kosinus terhadap vektor nol.
      if (norm === 0) vector[0] = 1;
      return norm === 0 ? vector : vector.map((v) => v / norm);
    });
  },
};

const overlap = (query: string, text: string) => {
  const words = new Set(stems(text));
  return new Set(stems(query).filter((w) => words.has(w))).size;
};

export const fakeReranker: Reranker = {
  async rerank(query, texts, topK) {
    return texts
      .map((text, index) => ({ index, score: overlap(query, text) }))
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .slice(0, topK)
      .map((r) => r.index);
  },
};

/** Porsi bobot kata pertanyaan yang harus ditemukan dalam satu kalimat supaya dianggap menjawab. */
const MIN_COVERAGE = 0.35;

/** Menjawab dengan kalimat sumber yang paling cocok, atau mengaku tidak tahu. */
export const fakeChatModel: ChatModel = {
  async *stream({ system, messages, signal }) {
    const question = messages.at(-1)?.content ?? "";
    const sentences = [...system.matchAll(/<sumber nomor="(\d+)"([^\n]*)>\n([\s\S]*?)\n<\/sumber>/g)].flatMap(([, n, attributes, body]) => {
      const heading = /bagian="([^"]*)"/.exec(attributes!)?.[1]?.split(">").at(-1) ?? "";
      return body!
        .split(/\n+|(?<=[.!?])\s+/)
        .map((text) => ({ n, text: text.trim(), words: new Set(stems(text)), heading: new Set(stems(heading)) }));
    });
    // Kata yang jarang muncul lebih menentukan daripada kata yang ada di mana-mana.
    const wanted = [...new Set(stems(question))].map((word) => {
      const found = sentences.filter((s) => s.words.has(word) || s.heading.has(word)).length;
      return { word, weight: Math.log(1 + (sentences.length + 1) / (found + 1)) };
    });
    const total = wanted.reduce((sum, w) => sum + w.weight, 0);
    let best = { score: 0, text: "" };
    for (const sentence of sentences) {
      // Judul bagian membantu mengenali topik, tetapi bukan jawabannya sendiri.
      if (!/[.!?]$/.test(sentence.text)) continue;
      const score = wanted.reduce((sum, { word, weight }) => {
        return sum + (sentence.words.has(word) ? weight : sentence.heading.has(word) ? weight * 0.6 : 0);
      }, 0);
      if (score > best.score && score / total >= MIN_COVERAGE) best = { score, text: `${sentence.text} [${sentence.n}]` };
    }
    const greeting = /^(halo|hai|hi|pagi|siang|sore|malam)\b/i.test(question.trim());
    const answer = best.text || (greeting ? "Halo! Silakan tanya apa saja." : "[[NO_ANSWER]]");
    for (const part of answer.match(/\S+\s*/g) ?? []) {
      signal?.throwIfAborted();
      await new Promise((resolve) => setTimeout(resolve, 5));
      yield { type: "text", text: part };
    }
    yield { type: "usage", inputTokens: Math.ceil(system.length / 4), outputTokens: Math.ceil(answer.length / 4) };
  },
};
