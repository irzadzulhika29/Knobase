import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { type LanguageModel, streamText } from "ai";
import { EMBEDDING_DIM } from "../db/schema/app.ts";
import { type CatalogModel, type Provider } from "./catalog.ts";
import type { ChatModel, Embedder, Reranker } from "./types.ts";

const SEARCH_TIMEOUT_MS = 30_000;

async function voyage<T>(baseUrl: string, apiKey: string, path: string, body: object, attempt = 0): Promise<T> {
  const res = await fetch(`${baseUrl}/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
  });
  if ((res.status === 429 || res.status >= 500) && attempt < 3) {
    await res.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** attempt));
    return voyage(baseUrl, apiKey, path, body, attempt + 1);
  }
  if (!res.ok) throw new Error(`Voyage ${path} gagal (${res.status}): ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as T;
}

export function voyageEmbedder(baseUrl: string, apiKey: string): Embedder {
  const model = "voyage-4";
  return {
    model,
    async embed(texts, kind) {
      const { data } = await voyage<{ data: { index: number; embedding: number[] }[] }>(baseUrl, apiKey, "embeddings", {
        input: texts,
        model,
        input_type: kind,
        output_dimension: EMBEDDING_DIM,
      });
      return data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
    },
  };
}

export function voyageReranker(baseUrl: string, apiKey: string): Reranker {
  return {
    async rerank(query, documents, topK) {
      const { data } = await voyage<{ data: { index: number; relevance_score: number }[] }>(baseUrl, apiKey, "rerank", {
        query,
        documents,
        model: "rerank-3-lite",
        top_k: topK,
      });
      return data.sort((a, b) => b.relevance_score - a.relevance_score).map((d) => d.index);
    },
  };
}

const languageModel: Record<Provider, (apiKey: string, id: string) => LanguageModel> = {
  anthropic: (apiKey, id) => createAnthropic({ apiKey })(id),
  openai: (apiKey, id) => createOpenAI({ apiKey })(id),
  google: (apiKey, id) => createGoogleGenerativeAI({ apiKey })(id),
};

export function liveChatModel(model: CatalogModel, apiKey: string): ChatModel {
  return {
    async *stream({ system, messages, signal }) {
      const result = streamText({
        model: languageModel[model.provider](apiKey, model.id),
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
