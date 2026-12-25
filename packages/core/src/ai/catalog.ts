import type { Env } from "../env.ts";

export type Provider = "anthropic" | "openai" | "google";
export type CatalogModel = {
  id: string;
  label: string;
  /** Kosong bila model ini hanya dibuka lewat Sumopod. */
  provider?: Provider;
  /** Nama model ini di Sumopod; kosong bila tidak tersedia di sana. */
  sumopod?: string;
  description: string;
  /** Kredit per balasan. Sebanding dengan biaya 5.000 token input + 500 token output, Haiku 5.5 = 1. */
  credits: number;
};

/** Harga dasar perhitungan dicek di halaman resmi tiap provider pada 25 Desember 2026. */
export const MODEL_CATALOG: CatalogModel[] = [
  {
    id: "claude-haiku-5-5",
    label: "Claude Haiku 5.5",
    provider: "anthropic",
    sumopod: "claude-haiku-5-5",
    description: "Cepat dan hemat. Cocok untuk sebagian besar chatbot layanan pelanggan.",
    credits: 1,
  },
  {
    id: "claude-sonnet-5-6",
    label: "Claude Sonnet 5.6",
    provider: "anthropic",
    description: "Lebih teliti untuk dokumen rumit atau pertanyaan yang butuh penalaran.",
    credits: 20,
  },
  {
    id: "claude-sonnet-5-5",
    label: "Claude Sonnet 5.5",
    sumopod: "claude-sonnet-5-5",
    description: "Lebih teliti untuk dokumen rumit atau pertanyaan yang butuh penalaran.",
    credits: 20,
  },
  {
    id: "gpt-6-luna",
    label: "GPT-6 Luna",
    provider: "openai",
    sumopod: "gpt-6-luna",
    description: "Model hemat dari OpenAI.",
    credits: 1,
  },
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    provider: "google",
    sumopod: "gemini/gemini-3.5-flash-lite",
    description: "Model ringan dari Google.",
    credits: 4,
  },
];

export const DEFAULT_MODEL = MODEL_CATALOG[0]!.id;
export const findModel = (id: string) => MODEL_CATALOG.find((m) => m.id === id);

const KEY: Record<Provider, "ANTHROPIC_API_KEY" | "OPENAI_API_KEY" | "GOOGLE_GENERATIVE_AI_API_KEY"> = {
  anthropic: "ANTHROPIC_API_KEY",
  openai: "OPENAI_API_KEY",
  google: "GOOGLE_GENERATIVE_AI_API_KEY",
};

export type ChatRoute = { via: Provider | "sumopod"; modelId: string; apiKey: string };

/** Key langsung dari pembuat model didahulukan; Sumopod mengisi sisanya. */
export function chatRoute(env: Env, { id, provider, sumopod }: CatalogModel): ChatRoute | null {
  const direct = provider && env[KEY[provider]];
  if (direct) return { via: provider, modelId: id, apiKey: direct };
  if (sumopod && env.SUMOPOD_API_KEY) return { via: "sumopod", modelId: sumopod, apiKey: env.SUMOPOD_API_KEY };
  return null;
}

/** Tanpa satu pun key chat, semua model dijalankan sebagai simulasi agar alurnya tetap bisa dicoba. */
export const chatIsSimulated = (env: Env) =>
  env.AI_MODE === "fake" || MODEL_CATALOG.every((model) => !chatRoute(env, model));
export const searchIsSimulated = (env: Env) => env.AI_MODE === "fake" || !env.PINECONE_API_KEY;

export const isAvailable = (env: Env, model: CatalogModel) =>
  chatIsSimulated(env) || chatRoute(env, model) !== null;
