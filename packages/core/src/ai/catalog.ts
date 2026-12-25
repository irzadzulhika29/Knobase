import type { Env } from "../env.ts";

export type Provider = "anthropic" | "openai" | "google";
export type CatalogModel = {
  id: string;
  label: string;
  provider: Provider;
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
    id: "gpt-6-luna",
    label: "GPT-6 Luna",
    provider: "openai",
    description: "Model hemat dari OpenAI.",
    credits: 1,
  },
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    provider: "google",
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

export const providerKey = (env: Env, provider: Provider) => env[KEY[provider]];

/** Tanpa satu pun key chat, semua model dijalankan sebagai simulasi agar alurnya tetap bisa dicoba. */
export const chatIsSimulated = (env: Env) =>
  env.AI_MODE === "fake" || (Object.keys(KEY) as Provider[]).every((p) => !providerKey(env, p));
export const searchIsSimulated = (env: Env) => env.AI_MODE === "fake" || !env.PINECONE_API_KEY;

export const isAvailable = (env: Env, model: CatalogModel) =>
  chatIsSimulated(env) || Boolean(providerKey(env, model.provider));
