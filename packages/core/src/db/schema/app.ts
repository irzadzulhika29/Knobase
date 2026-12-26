import { sql, type SQL } from "drizzle-orm";
import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  vector,
} from "drizzle-orm/pg-core";
import { type AvatarId, DEFAULT_AVATAR } from "../../avatars.ts";
import { organization } from "./auth.ts";

export const EMBEDDING_DIM = 1024;

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });

const at = (name: string) => timestamp(name, { withTimezone: true });
const workspaceRef = () =>
  text("workspace_id")
    .notNull()
    .references(() => organization.id, { onDelete: "cascade" });
const projectRef = () =>
  uuid("project_id")
    .notNull()
    .references(() => project.id, { onDelete: "cascade" });

export const project = pgTable(
  "project",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: workspaceRef(),
    name: text("name").notNull(),
    chatModel: text("chat_model").notNull().default("claude-haiku-5-5"),
    accentColor: text("accent_color").notNull().default("#1EC0DA"),
    allowedOrigins: text("allowed_origins").array().notNull().default([]),
    createdAt: at("created_at").notNull().defaultNow(),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [index("project_workspace_idx").on(t.workspaceId)],
).enableRLS();

export type Tone = "ramah" | "formal" | "santai";
export type AnswerLength = "ringkas" | "sedang" | "lengkap";
export type AnswerLanguage = "ikuti" | "id" | "en";

export const persona = pgTable("persona", {
  projectId: uuid("project_id")
    .primaryKey()
    .references(() => project.id, { onDelete: "cascade" }),
  workspaceId: workspaceRef(),
  botName: text("bot_name").notNull(),
  avatar: text("avatar").$type<AvatarId>().notNull().default(DEFAULT_AVATAR),
  instructions: text("instructions").notNull().default(""),
  tone: text("tone").$type<Tone>().notNull().default("ramah"),
  answerLength: text("answer_length").$type<AnswerLength>().notNull().default("ringkas"),
  language: text("language").$type<AnswerLanguage>().notNull().default("ikuti"),
  greeting: text("greeting").notNull(),
  suggestions: text("suggestions").array().notNull().default([]),
  fallbackMessage: text("fallback_message").notNull(),
  contact: text("contact").notNull().default(""),
  showSources: boolean("show_sources").notNull().default(true),
  updatedAt: at("updated_at").notNull().defaultNow(),
}).enableRLS();

export type DocumentStatus = "queued" | "processing" | "ready" | "failed";

export const document = pgTable(
  "document",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: workspaceRef(),
    projectId: projectRef(),
    name: text("name").notNull(),
    kind: text("kind").$type<"pdf" | "docx" | "txt" | "md">().notNull(),
    size: integer("size").notNull(),
    sha256: text("sha256").notNull(),
    status: text("status").$type<DocumentStatus>().notNull().default("queued"),
    error: text("error"),
    chunkCount: integer("chunk_count").notNull().default(0),
    /** Tempat vektor dan model embedding yang dipakai, lihat `indexTag`. */
    indexedWith: text("indexed_with"),
    createdAt: at("created_at").notNull().defaultNow(),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [unique("document_project_sha_uq").on(t.projectId, t.sha256)],
).enableRLS();

export const chunk = pgTable(
  "chunk",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: workspaceRef(),
    projectId: projectRef(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => document.id, { onDelete: "cascade" }),
    ordinal: integer("ordinal").notNull(),
    heading: text("heading"),
    page: integer("page"),
    text: text("text").notNull(),
    tsv: tsvector("tsv")
      .notNull()
      .generatedAlwaysAs((): SQL => sql`to_tsvector('simple', coalesce(heading, '') || ' ' || text)`),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIM }).notNull(),
  },
  (t) => [
    unique("chunk_document_ordinal_uq").on(t.documentId, t.ordinal),
    index("chunk_project_idx").on(t.projectId),
    index("chunk_tsv_idx").using("gin", t.tsv),
  ],
).enableRLS();

export type ConversationChannel = "playground" | "web" | "api";

export const conversation = pgTable(
  "conversation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: workspaceRef(),
    projectId: projectRef(),
    channel: text("channel").$type<ConversationChannel>().notNull(),
    createdAt: at("created_at").notNull().defaultNow(),
    lastMessageAt: at("last_message_at").notNull().defaultNow(),
  },
  (t) => [index("conversation_project_idx").on(t.projectId, t.lastMessageAt)],
).enableRLS();

export type MessageSource = { n: number; documentName: string; heading: string | null; page: number | null };

export const message = pgTable(
  "message",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: workspaceRef(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversation.id, { onDelete: "cascade" }),
    role: text("role").$type<"user" | "assistant">().notNull(),
    content: text("content").notNull(),
    sources: jsonb("sources").$type<MessageSource[]>().notNull().default([]),
    /** Hanya untuk balasan bot: false bila jawabannya tidak ditemukan di file. */
    answered: boolean("answered"),
    model: text("model"),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [index("message_conversation_idx").on(t.conversationId, t.createdAt)],
).enableRLS();

export const apiKey = pgTable(
  "api_key",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: workspaceRef(),
    projectId: projectRef(),
    kind: text("kind").$type<"pk" | "sk">().notNull(),
    name: text("name").notNull(),
    hash: text("hash").notNull().unique(),
    /** pk_ memang publik sehingga disimpan utuh; untuk sk_ hanya potongan awalnya. */
    display: text("display").notNull(),
    createdAt: at("created_at").notNull().defaultNow(),
    lastUsedAt: at("last_used_at"),
    revokedAt: at("revoked_at"),
  },
  (t) => [index("api_key_project_idx").on(t.projectId)],
).enableRLS();

export const usagePeriod = pgTable(
  "usage_period",
  {
    workspaceId: workspaceRef(),
    /** Bulan UTC, contoh "2026-12". */
    period: text("period").notNull(),
    used: integer("used").notNull().default(0),
    creditLimit: integer("credit_limit").notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.period] })],
).enableRLS();

export const usageEvent = pgTable(
  "usage_event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: workspaceRef(),
    projectId: projectRef(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    credits: integer("credits").notNull(),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [index("usage_event_workspace_idx").on(t.workspaceId, t.createdAt)],
).enableRLS();

export const rateLimit = pgTable(
  "rate_limit",
  {
    key: text("key").notNull(),
    windowStart: at("window_start").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
).enableRLS();
