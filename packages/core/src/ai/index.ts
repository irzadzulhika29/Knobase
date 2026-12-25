import type { Env } from "../env.ts";
import { UserError } from "../errors.ts";
import { chatIsSimulated, findModel, providerKey, searchIsSimulated } from "./catalog.ts";
import { fakeChatModel, fakeEmbedder, fakeReranker } from "./fake.ts";
import { bgeEmbedder, cloudflareAiUrl, keepOrder, liveChatModel, pineconeReranker } from "./live.ts";
import type { Ai } from "./types.ts";

export function createAi(env: Env): Ai {
  const search = searchIsSimulated(env)
    ? { embedder: fakeEmbedder, reranker: fakeReranker }
    : {
        embedder: bgeEmbedder({ baseUrl: cloudflareAiUrl(env.CLOUDFLARE_ACCOUNT_ID!), apiToken: env.CLOUDFLARE_API_TOKEN! }),
        reranker: env.RERANK === "on" ? pineconeReranker({ apiKey: env.PINECONE_API_KEY! }) : keepOrder,
      };
  return {
    ...search,
    chat(modelId) {
      const model = findModel(modelId);
      if (!model) throw new UserError("model_unavailable", "Model AI project ini tidak lagi tersedia.");
      if (chatIsSimulated(env)) return fakeChatModel;
      const key = providerKey(env, model.provider);
      if (!key) throw new UserError("model_unavailable", `${model.label} belum aktif di server ini.`);
      return liveChatModel(model, key);
    },
  };
}
