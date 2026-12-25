import { EMBEDDING_DIM } from "../db/schema/app.ts";
import type { ChatModel, Embedder, Reranker } from "./types.ts";
import { keywords } from "./words.ts";

/** Implementasi simulasi: deterministik, tanpa jaringan, berbasis kecocokan kata. */

function hash(word: string): number {
  let h = 2166136261;
  for (let i = 0; i < word.length; i++) h = Math.imul(h ^ word.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const fakeEmbedder: Embedder = {
  model: "simulasi-kata",
  async embed(texts) {
    return texts.map((text) => {
      const vector = new Array<number>(EMBEDDING_DIM).fill(0);
      for (const word of keywords(text)) vector[hash(word) % EMBEDDING_DIM]! += 1;
      const norm = Math.hypot(...vector);
      // pgvector tidak bisa menghitung jarak kosinus terhadap vektor nol.
      if (norm === 0) vector[0] = 1;
      return norm === 0 ? vector : vector.map((v) => v / norm);
    });
  },
};

const overlap = (query: string, text: string) => {
  const words = new Set(keywords(text));
  return new Set(keywords(query).filter((w) => words.has(w))).size;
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

/** Menjawab dengan kalimat sumber yang paling cocok, atau mengaku tidak tahu. */
export const fakeChatModel: ChatModel = {
  async *stream({ system, messages, signal }) {
    const question = messages.at(-1)?.content ?? "";
    let best = { score: 0, text: "" };
    for (const [, n, body] of system.matchAll(/<sumber nomor="(\d+)"[^\n]*>\n([\s\S]*?)\n<\/sumber>/g)) {
      for (const sentence of body!.split(/\n+|(?<=[.!?])\s+/)) {
        const matches = overlap(question, sentence);
        // Kalimat utuh lebih berguna daripada judul yang kebetulan memuat kata yang sama.
        const score = matches && matches + (/[.!?]$/.test(sentence.trim()) ? 0.5 : 0);
        if (score > best.score) best = { score, text: `${sentence.trim()} [${n}]` };
      }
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
