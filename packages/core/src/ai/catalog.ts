import type { Env } from "../env.ts";

export type Provider = "anthropic" | "openai" | "google";
export type CatalogModel = {
  id: string;
  label: string;
  /** Pembuat model, dipakai untuk mengelompokkan daftar. */
  maker: string;
  /** Kosong bila model ini hanya dibuka lewat Sumopod. */
  provider?: Provider;
  /** Nama model ini di Sumopod; kosong bila tidak tersedia di sana. */
  sumopod?: string;
  /** Tampil langsung di pemilih model; sisanya di bawah "Model lain". */
  featured?: true;
  description: string;
  credits: number;
};

/** Kredit per balasan dari harga per 1 juta token: 5.000 token input + 500 token output, dengan Haiku 5.5 = 1. */
const perReply = (input: number, output: number) => Math.max(1, Math.round((input * 10 + output) / 1.5));

/**
 * Harga dicek pada 25 Desember 2026 di halaman resmi tiap provider dan daftar model Sumopod.
 * Yang dipakai harga normal, bukan harga diskon, supaya kredit tidak berubah saat promonya berakhir.
 */
export const MODEL_CATALOG: CatalogModel[] = [
  {
    id: "claude-haiku-5-5",
    label: "Claude Haiku 5.5",
    maker: "Anthropic",
    provider: "anthropic",
    sumopod: "claude-haiku-5-5",
    featured: true,
    description: "Cepat dan hemat untuk chat pelanggan",
    credits: perReply(0.1, 0.5),
  },
  {
    id: "claude-sonnet-5-6",
    label: "Claude Sonnet 5.6",
    maker: "Anthropic",
    provider: "anthropic",
    featured: true,
    description: "Lebih teliti untuk dokumen rumit",
    credits: perReply(2, 10),
  },
  {
    id: "claude-sonnet-5-5",
    label: "Claude Sonnet 5.5",
    maker: "Anthropic",
    sumopod: "claude-sonnet-5-5",
    featured: true,
    description: "Lebih teliti untuk dokumen rumit",
    credits: perReply(2, 10),
  },
  {
    id: "gpt-6-luna",
    label: "GPT-6 Luna",
    maker: "OpenAI",
    provider: "openai",
    sumopod: "gpt-6-luna",
    featured: true,
    description: "Model hemat dari OpenAI",
    credits: 1,
  },
  {
    id: "gpt-5.6-luna",
    label: "GPT-5.6 Luna",
    maker: "OpenAI",
    sumopod: "gpt-5.6-luna",
    description: "Generasi sebelum GPT-6 Luna",
    credits: perReply(0.2, 1.2),
  },
  {
    id: "gpt-5.4-nano",
    label: "GPT-5.4 Nano",
    maker: "OpenAI",
    sumopod: "gpt-5.4-nano",
    description: "Ukuran terkecil dari keluarga GPT-5.4",
    credits: perReply(0.2, 1.25),
  },
  {
    id: "gpt-4.1-mini",
    label: "GPT-4.1 Mini",
    maker: "OpenAI",
    sumopod: "gpt-4.1-mini",
    description: "Model lama OpenAI dengan ruang konteks besar",
    credits: perReply(0.4, 1.6),
  },
  {
    id: "gpt-4o-mini",
    label: "GPT-4o Mini",
    maker: "OpenAI",
    sumopod: "gpt-4o-mini",
    description: "Model lama OpenAI yang hemat",
    credits: perReply(0.15, 0.6),
  },
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    maker: "Google",
    provider: "google",
    sumopod: "gemini/gemini-3.5-flash-lite",
    featured: true,
    description: "Model ringan dari Google",
    credits: perReply(0.3, 2.5),
  },
  {
    id: "gemini-3.8-flash",
    label: "Gemini 3.8 Flash",
    maker: "Google",
    sumopod: "gemini/gemini-3.8-flash",
    description: "Lebih mampu dari Flash-Lite, dengan biaya lebih tinggi",
    credits: perReply(0.75, 3.75),
  },
  {
    id: "gemini-3.7-flash",
    label: "Gemini 3.7 Flash",
    maker: "Google",
    sumopod: "gemini/gemini-3.7-flash",
    description: "Generasi sebelum Gemini 3.8 Flash",
    credits: perReply(0.75, 3.75),
  },
  {
    id: "gemini-3-flash-preview",
    label: "Gemini 3 Flash Preview",
    maker: "Google",
    sumopod: "gemini/gemini-3-flash-preview",
    description: "Versi pratinjau, bisa berubah sewaktu-waktu",
    credits: perReply(0.5, 3),
  },
  {
    id: "gemini-3.1-flash-lite",
    label: "Gemini 3.1 Flash-Lite",
    maker: "Google",
    sumopod: "gemini/gemini-3.1-flash-lite",
    description: "Generasi sebelum Gemini 3.5 Flash-Lite",
    credits: perReply(0.25, 1.5),
  },
  {
    id: "deepseek-v4.1-flash:fast",
    label: "DeepSeek V4.1 Flash Fast",
    maker: "DeepSeek",
    sumopod: "deepseek-v4.1-flash:fast",
    featured: true,
    description: "Model hemat lewat jalur cepat",
    credits: perReply(0.3, 1.2),
  },
  {
    id: "deepseek-v4.1-flash-1214",
    label: "DeepSeek V4.1 Flash 1214",
    maker: "DeepSeek",
    sumopod: "deepseek-v4.1-flash-1214",
    description: "Rilis 1214, dijalankan Sumopod",
    credits: perReply(0.3, 1.2),
  },
  {
    id: "deepseek-v4.1-flash-1017",
    label: "DeepSeek V4.1 Flash 1017",
    maker: "DeepSeek",
    sumopod: "deepseek-v4.1-flash-1017",
    description: "Rilis 1017, dijalankan DeepSeek",
    credits: perReply(0.3, 1.2),
  },
  {
    id: "deepseek-v4.1-flash-1017:tencent",
    label: "DeepSeek V4.1 Flash 1017 (Tencent)",
    maker: "DeepSeek",
    sumopod: "deepseek-v4.1-flash-1017:tencent",
    description: "Rilis 1017, dijalankan Tencent",
    credits: perReply(0.3, 1.2),
  },
  {
    id: "deepseek-v4.1-flash:netra",
    label: "DeepSeek V4.1 Flash (Netra)",
    maker: "DeepSeek",
    sumopod: "deepseek-v4.1-flash:netra",
    description: "Dijalankan Netra Runtime",
    credits: perReply(0.3, 1.2),
  },
  {
    id: "deepseek-v4-flash",
    label: "DeepSeek V4 Flash",
    maker: "DeepSeek",
    sumopod: "deepseek-v4-flash",
    description: "Generasi sebelum V4.1",
    credits: perReply(0.3, 1.2),
  },
  {
    id: "deepseek-flash",
    label: "DeepSeek Flash",
    maker: "DeepSeek",
    sumopod: "deepseek-flash",
    description: "Tanpa nomor versi, jadi isinya bisa berganti sewaktu-waktu",
    credits: perReply(0.3, 1.2),
  },
  {
    id: "mimo-v2.6-flash",
    label: "MiMo V2.6 Flash",
    maker: "Xiaomi",
    sumopod: "mimo-v2.6-flash",
    description: "Model hemat dari Xiaomi",
    credits: perReply(0.143, 0.29),
  },
  {
    id: "mimo-v2.6-pro",
    label: "MiMo V2.6 Pro",
    maker: "Xiaomi",
    sumopod: "mimo-v2.6-pro",
    description: "Versi MiMo yang lebih besar",
    credits: perReply(0.429, 0.86),
  },
  {
    id: "qwen3.8-flash",
    label: "Qwen3.8 Flash",
    maker: "Alibaba",
    sumopod: "qwen3.8-flash",
    description: "Model hemat dari Alibaba",
    credits: perReply(0.15, 0.47),
  },
  {
    id: "MiniMax-M3.1-Flash",
    label: "MiniMax M3.1 Flash",
    maker: "MiniMax",
    sumopod: "MiniMax-M3.1-Flash",
    description: "Model hemat dari MiniMax",
    credits: perReply(0.15, 0.6),
  },
  {
    id: "glm-5.3-flash:fast",
    label: "GLM-5.3 Flash Fast",
    maker: "Z.ai",
    sumopod: "glm-5.3-flash:fast",
    description: "GLM Flash lewat jalur cepat Sumopod",
    credits: perReply(0.37, 1.25),
  },
  {
    id: "seed-2-0-lite",
    label: "Seed 2.0 Lite",
    maker: "ByteDance",
    sumopod: "seed-2-0-lite",
    description: "Versi hemat dari Seed 2.0",
    credits: perReply(0.25, 2),
  },
  {
    id: "seed-2-0-pro",
    label: "Seed 2.0 Pro",
    maker: "ByteDance",
    sumopod: "seed-2-0-pro",
    description: "Versi Seed 2.0 yang lebih besar",
    credits: perReply(0.5, 3),
  },
  {
    id: "seed-2-0-code",
    label: "Seed 2.0 Code",
    maker: "ByteDance",
    sumopod: "seed-2-0-code",
    description: "Dibuat untuk kode, kurang cocok untuk layanan pelanggan",
    credits: perReply(0.5, 3),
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
