export interface Embedder {
  /** Disimpan di setiap potongan, supaya vektor dari model berbeda tidak pernah dibandingkan. */
  readonly model: string;
  embed(texts: string[], kind: "document" | "query"): Promise<number[][]>;
}

export interface Reranker {
  /** Mengembalikan indeks `texts` dari yang paling relevan, paling banyak `topK`. */
  rerank(query: string, texts: string[], topK: number): Promise<number[]>;
}

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type ChatPart = { type: "text"; text: string } | { type: "usage"; inputTokens: number; outputTokens: number };

export interface ChatModel {
  stream(input: { system: string; messages: ChatTurn[]; maxOutputTokens?: number; signal?: AbortSignal }): AsyncIterable<ChatPart>;
}

export interface Ai {
  embedder: Embedder;
  reranker: Reranker;
  /** Melempar `UserError` bila model tidak dikenal atau key-nya belum dipasang. */
  chat(modelId: string): ChatModel;
}
