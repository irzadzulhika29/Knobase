import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { findModel } from "../ai/catalog.ts";
import type { Ai, ChatModel, ChatTurn } from "../ai/types.ts";
import type { Db } from "../db/client.ts";
import {
  conversation,
  type ConversationChannel,
  message,
  type MessageSource,
  usageEvent,
} from "../db/schema/index.ts";
import { isUuid, UserError } from "../errors.ts";
import { MAX_ANSWER_TOKENS, MAX_HISTORY_CHARS, MAX_MESSAGE_CHARS, MAX_REWRITE_TOKENS } from "../limits.ts";
import { getPersona, type Persona } from "../personas.ts";
import { getProject } from "../projects.ts";
import { refundCredits, refundDailyCredits, reserveCredits, reserveDailyCredits } from "../quota.ts";
import { retrieve } from "../rag/retrieve.ts";
import { AnswerFilter } from "./answer-filter.ts";
import { buildPrompt, NO_ANSWER, REWRITE_PROMPT } from "./prompt.ts";
import type { VectorStore } from "../vectors/types.ts";

const HISTORY_MESSAGES = 8;
const TIMEOUT_MS = 60_000;

export type ChatErrorCode =
  | "invalid_message"
  | "not_found"
  | "quota_exceeded"
  | "model_unavailable"
  | "provider_error";
export type ChatEvent =
  | { type: "delta"; text: string }
  | { type: "sources"; sources: MessageSource[] }
  | { type: "done"; conversationId: string; answered: boolean }
  | { type: "error"; code: ChatErrorCode; message: string };

export type ChatDeps = { db: Db; ai: Ai; vectors: VectorStore; monthlyCredits: number };
export type ChatInput = {
  workspaceId: string;
  projectId: string;
  channel: ConversationChannel;
  message: string;
  conversationId?: string;
  /** Hanya untuk mencoba di playground. Channel lain selalu memakai model yang tersimpan di project. */
  modelId?: string;
  /** Alamat pengunjung widget. Bila terisi, jatah kredit harian berlaku. */
  visitor?: string;
  signal?: AbortSignal;
};

const fail = (code: ChatErrorCode, text: string): ChatEvent => ({ type: "error", code, message: text });

export const fallbackText = (p: Pick<Persona, "fallbackMessage" | "contact">) =>
  p.contact ? `${p.fallbackMessage}\n\n${p.contact}` : p.fallbackMessage;

async function loadHistory(db: Db, input: ChatInput): Promise<ChatTurn[] | null> {
  if (!input.conversationId) return [];
  if (!isUuid(input.conversationId)) return null;
  const [found] = await db
    .select({ id: conversation.id })
    .from(conversation)
    .where(
      and(
        eq(conversation.id, input.conversationId),
        eq(conversation.workspaceId, input.workspaceId),
        eq(conversation.projectId, input.projectId),
        eq(conversation.channel, input.channel),
      ),
    );
  if (!found) return null;
  const rows = await db
    .select({ role: message.role, content: message.content })
    .from(message)
    .where(eq(message.conversationId, found.id))
    .orderBy(desc(message.createdAt))
    .limit(HISTORY_MESSAGES);
  // Nomor kutipan lama merujuk ke sumber yang sudah berbeda.
  return rows.reverse().map((r) => ({ role: r.role, content: r.content.replace(/\s*\[\d{1,2}\]/g, "").slice(0, MAX_HISTORY_CHARS) }));
}

/** Pertanyaan lanjutan seperti "kalau ke Papua?" perlu dilengkapi dulu sebelum dicari. */
async function standaloneQuestion(model: ChatModel, history: ChatTurn[], question: string, signal: AbortSignal) {
  if (history.length === 0) return { query: question, inputTokens: 0, outputTokens: 0 };
  let query = "";
  let [inputTokens, outputTokens] = [0, 0];
  try {
    const messages: ChatTurn[] = [...history, { role: "user", content: question }];
    for await (const part of model.stream({ system: REWRITE_PROMPT, messages, maxOutputTokens: MAX_REWRITE_TOKENS, signal })) {
      if (part.type === "text") query += part.text;
      else ({ inputTokens, outputTokens } = part);
    }
  } catch (error) {
    signal.throwIfAborted();
    console.error("[chat] penulisan ulang pertanyaan gagal:", error);
  }
  query = query.trim();
  if (!query || query.includes(NO_ANSWER) || query.length > MAX_MESSAGE_CHARS) {
    const previous = history.findLast((t) => t.role === "user")?.content ?? "";
    query = `${previous}\n${question}`;
  }
  return { query, inputTokens, outputTokens };
}

export async function* chat({ db, ai, vectors, monthlyCredits }: ChatDeps, input: ChatInput): AsyncGenerator<ChatEvent> {
  const { workspaceId, projectId } = input;
  const question = input.message.trim();
  if (!question) return yield fail("invalid_message", "Pesan tidak boleh kosong.");
  if (question.length > MAX_MESSAGE_CHARS) {
    return yield fail("invalid_message", `Pesan maksimal ${MAX_MESSAGE_CHARS.toLocaleString("id-ID")} karakter.`);
  }

  const [project, persona, history] = await Promise.all([
    getProject(db, workspaceId, projectId),
    getPersona(db, workspaceId, projectId),
    loadHistory(db, input),
  ]);
  if (!project || !persona) return yield fail("not_found", "Chatbot tidak ditemukan.");
  if (!history) return yield fail("not_found", "Percakapan tidak ditemukan. Mulai percakapan baru.");

  const modelId = input.modelId ?? project.chatModel;
  const entry = findModel(modelId);
  if (!entry) return yield fail("model_unavailable", "Model AI ini tidak tersedia.");
  const { credits } = entry;
  let model: ChatModel;
  try {
    model = ai.chat(modelId);
  } catch (error) {
    if (error instanceof UserError) return yield fail("model_unavailable", error.message);
    throw error;
  }

  const startedAt = new Date();
  const { visitor } = input;
  if (visitor && !(await reserveDailyCredits(db, workspaceId, visitor, credits, { limit: monthlyCredits, now: startedAt }))) {
    return yield fail("quota_exceeded", "Batas chat untuk hari ini sudah tercapai. Coba lagi besok.");
  }
  if (!(await reserveCredits(db, workspaceId, credits, { limit: monthlyCredits, now: startedAt }))) {
    return yield fail("quota_exceeded", "Chatbot ini sedang tidak bisa menjawab karena kuota bulan ini sudah habis.");
  }

  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const signal = input.signal ? AbortSignal.any([input.signal, timeout]) : timeout;
  const conversationId = input.conversationId ?? randomUUID();
  const usage = { inputTokens: 0, outputTokens: 0 };
  let answer = "";
  let sources: MessageSource[] = [];
  // Begitu model dipanggil, biayanya sudah keluar. Memutus koneksi tidak boleh menjadi cara mendapat balasan gratis;
  // kredit hanya kembali bila model belum dipanggil atau kesalahannya bukan dari pengguna.
  let keepCredits = false;
  let recorded = false;

  /** `answered` null berarti pengunjung pergi sebelum jawabannya selesai. */
  async function record(answered: boolean | null) {
    const finishedAt = new Date();
    await db.transaction(async (tx) => {
      await tx.insert(usageEvent).values({ workspaceId, projectId, model: modelId, credits, ...usage });
      // Belum ada teks yang tampil. Balasan kosong di riwayat akan ditolak provider pada pesan berikutnya.
      if (!answer) return;
      await tx
        .insert(conversation)
        .values({ id: conversationId, workspaceId, projectId, channel: input.channel, lastMessageAt: finishedAt })
        .onConflictDoUpdate({ target: conversation.id, set: { lastMessageAt: finishedAt } });
      const shared = { workspaceId, conversationId };
      await tx.insert(message).values([
        { ...shared, role: "user", content: question, createdAt: startedAt },
        { ...shared, role: "assistant", content: answer, sources, answered, model: modelId, createdAt: finishedAt },
      ]);
    });
    recorded = true;
  }

  try {
    signal.throwIfAborted();
    keepCredits = history.length > 0;
    const rewritten = await standaloneQuestion(model, history, question, signal);
    const chunks = await retrieve({ db, ai, vectors }, { workspaceId, projectId, query: rewritten.query });
    // Jangan membayar model untuk jawaban yang sudah tidak ditunggu siapa pun.
    signal.throwIfAborted();

    const filter = new AnswerFilter(chunks.length, { showCitations: persona.showSources });
    usage.inputTokens += rewritten.inputTokens;
    usage.outputTokens += rewritten.outputTokens;
    const emit = (text: string): ChatEvent[] => {
      // Spasi di awal jawaban tidak berguna dan membuat gelembung chat tampak kosong.
      const visible = answer ? text : text.trimStart();
      if (!visible) return [];
      answer += visible;
      return [{ type: "delta", text: visible }];
    };

    const messages: ChatTurn[] = [...history, { role: "user", content: question }];
    keepCredits = true;
    const system = buildPrompt({ persona, chunks });
    for await (const part of model.stream({ system, messages, maxOutputTokens: MAX_ANSWER_TOKENS, signal })) {
      if (part.type === "text") {
        for (const event of emit(filter.push(part.text))) yield event;
      } else {
        usage.inputTokens += part.inputTokens;
        usage.outputTokens += part.outputTokens;
      }
    }
    yield* emit(filter.end());
    const answered = !filter.noAnswer && answer !== "";
    if (!answered) yield* emit(`${answer ? "\n\n" : ""}${fallbackText(persona)}`);

    sources = [...filter.cited]
      .sort((a, b) => a - b)
      .map((n): MessageSource => {
        const { documentName, heading, page } = chunks[n - 1]!;
        return { n, documentName, heading, page };
      });

    await record(answered);

    if (persona.showSources && sources.length) yield { type: "sources", sources };
    yield { type: "done", conversationId, answered };
  } catch (error) {
    if (input.signal?.aborted) return;
    // Jawaban yang sengaja dibuat sangat panjang sampai waktunya habis tetap dihitung.
    keepCredits = timeout.aborted && answer !== "";
    console.error("[chat] gagal menjawab:", error);
    yield fail("provider_error", "Maaf, jawaban gagal dibuat. Coba kirim lagi sebentar lagi.");
  } finally {
    if (!keepCredits) {
      await refundCredits(db, workspaceId, credits, startedAt);
      if (visitor) await refundDailyCredits(db, workspaceId, visitor, credits, startedAt);
    } else if (!recorded) await record(null);
  }
}
