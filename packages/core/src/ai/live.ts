import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { type LanguageModel, streamText } from "ai";
import { EMBEDDING_DIM } from "../db/schema/app.ts";
import { requestJson } from "../http.ts";
import { PINECONE_API, pineconeHeaders, type PineconeOptions } from "../vectors/pinecone.ts";
import type { ChatRoute } from "./catalog.ts";
import type { ChatModel, Embedder, Reranker } from "./types.ts";

/** Endpoint yang kompatibel dengan OpenAI di Cloudflare Workers AI. */
export const cloudflareAiUrl = (accountId: string) => `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1`;

type EmbedderOptions = { baseUrl: string; apiToken: string; retryDelayMs?: number };

export function bgeEmbedder({ baseUrl, apiToken, retryDelayMs }: EmbedderOptions): Embedder {
  return {
    model: "bge-m3",
    // bge-m3 tidak membedakan dokumen dan pertanyaan.
    async embed(texts) {
      const { data } = await requestJson<{ data: { index: number; embedding: number[] }[] }>({
        label: "Cloudflare (embedding)",
        url: `${baseUrl}/embeddings`,
        headers: { authorization: `Bearer ${apiToken}` },
        body: { model: "@cf/baai/bge-m3", input: texts },
        retryDelayMs,
      });
      const vectors = data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
      if (vectors.length !== texts.length || vectors.some((v) => v.length !== EMBEDDING_DIM)) {
        throw new Error(`Balasan embedding tidak sesuai: butuh ${texts.length} vektor ${EMBEDDING_DIM} dimensi.`);
      }
      return vectors;
    },
  };
}

type RerankerOptions = Pick<PineconeOptions, "apiKey" | "apiUrl" | "retryDelayMs">;

export function pineconeReranker({ apiKey, apiUrl = PINECONE_API, retryDelayMs }: RerankerOptions): Reranker {
  return {
    async rerank(query, texts, topK) {
      const { data } = await requestJson<{ data: { index: number; score: number }[] }>({
        label: "Pinecone (rerank)",
        url: `${apiUrl}/rerank`,
        headers: pineconeHeaders(apiKey),
        body: {
          model: "bge-reranker-v2-m3",
          query,
          documents: texts.map((text) => ({ text })),
          top_n: Math.min(topK, texts.length),
          return_documents: false,
          parameters: { truncate: "END" },
        },
        retryRateLimit: false,
        retryDelayMs,
      });
      return data.sort((a, b) => b.score - a.score).map((d) => d.index);
    },
  };
}

/** Memakai urutan gabungan dari pencarian apa adanya. */
export const keepOrder: Reranker = {
  rerank: async (_query, texts, topK) => [...texts.keys()].slice(0, topK),
};

const languageModel: Record<ChatRoute["via"], (apiKey: string, id: string, sumopodUrl: string) => LanguageModel> = {
  anthropic: (apiKey, id) => createAnthropic({ apiKey })(id),
  openai: (apiKey, id) => createOpenAI({ apiKey })(id),
  google: (apiKey, id) => createGoogleGenerativeAI({ apiKey })(id),
  // Kompatibel dengan Chat Completions, bukan Responses API yang menjadi bawaan SDK.
  sumopod: (apiKey, id, baseURL) => createOpenAI({ apiKey, baseURL }).chat(id),
};

export function liveChatModel({ via, modelId, apiKey }: ChatRoute, sumopodUrl: string): ChatModel {
  return {
    async *stream({ system, messages, signal }) {
      const result = streamText({
        model: languageModel[via](apiKey, modelId, sumopodUrl),
        instructions: system,
        messages,
        abortSignal: signal,
        // Token berpikir ikut dihitung di sini, jadi jangan dibuat terlalu ketat.
        maxOutputTokens: 4000,
        // Jawaban dari sumber yang sudah disediakan tidak butuh penalaran panjang.
        providerOptions: {
          anthropic: { effort: "low" },
          openai: { reasoningEffort: "low" },
          google: { thinkingConfig: { thinkingLevel: "low" } },
        },
        onError: () => {}, // Diteruskan lewat bagian "error" di bawah.
      });
      for await (const part of result.fullStream) {
        if (part.type === "text-delta") yield { type: "text", text: part.text };
        else if (part.type === "error") throw part.error;
        else if (part.type === "abort") throw new DOMException("Dibatalkan", "AbortError");
        else if (part.type === "finish") {
          const { inputTokens = 0, outputTokens = 0 } = part.totalUsage;
          yield { type: "usage", inputTokens, outputTokens };
        }
      }
    },
  };
}
