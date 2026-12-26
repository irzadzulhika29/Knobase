"use server";
import { findModel, isAvailable } from "@knobase/core/ai/catalog";
import { type ApiKeyKind, createApiKey, revokeApiKey, setAllowedOrigins } from "@knobase/core/api-keys";
import { renameWorkspace } from "@knobase/core/auth";
import { deleteDocument, retryDocument } from "@knobase/core/documents";
import { UserError } from "@knobase/core/errors";
import { type AnswerOptions, type PersonaInput, updateAnswerOptions, updatePersona } from "@knobase/core/personas";
import { createProject, deleteProject, updateProject } from "@knobase/core/projects";
import { refresh } from "next/cache";
import { runJobsAfterReply } from "./jobs";
import { services } from "./server";
import { requireWorkspace } from "./session";

export type Result<T = undefined> = { ok: true; data: T } | { ok: false; message: string };

/** Galat yang memang untuk pengguna dikembalikan sebagai pesan; sisanya tetap menjadi galat server. */
async function attempt<T>(run: () => Promise<T>): Promise<Result<T>> {
  try {
    const data = await run();
    refresh();
    return { ok: true, data };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, message: error.message };
    throw error;
  }
}

const gone = () => new UserError("not_found", "Project ini sudah tidak ada.");

export async function renameWorkspaceAction(name: string): Promise<Result> {
  const { workspaceId } = await requireWorkspace();
  return attempt(async () => {
    await renameWorkspace(services().db, workspaceId, String(name));
    return undefined;
  });
}

export async function createProjectAction(name: string): Promise<Result<string>> {
  const { workspaceId } = await requireWorkspace();
  return attempt(async () => (await createProject(services().db, workspaceId, { name: String(name) })).id);
}

export async function renameProjectAction(projectId: string, name: string): Promise<Result> {
  const { workspaceId } = await requireWorkspace();
  return attempt(async () => {
    if (!(await updateProject(services().db, workspaceId, projectId, { name: String(name) }))) throw gone();
    return undefined;
  });
}

export async function deleteProjectAction(projectId: string): Promise<Result> {
  const { workspaceId } = await requireWorkspace();
  const { db, queue } = services();
  return attempt(async () => {
    if (!(await deleteProject({ db, queue: await queue() }, workspaceId, projectId))) throw gone();
    runJobsAfterReply();
    return undefined;
  });
}

const fileGone = () => new UserError("not_found", "File ini sudah tidak ada.");

export async function deleteDocumentAction(projectId: string, documentId: string): Promise<Result> {
  const { workspaceId } = await requireWorkspace();
  const { db, queue } = services();
  return attempt(async () => {
    if (!(await deleteDocument({ db, queue: await queue() }, workspaceId, projectId, documentId))) throw fileGone();
    runJobsAfterReply();
    return undefined;
  });
}

export async function retryDocumentAction(projectId: string, documentId: string): Promise<Result> {
  const { workspaceId } = await requireWorkspace();
  const { db, queue } = services();
  return attempt(async () => {
    if (!(await retryDocument({ db, queue: await queue() }, workspaceId, projectId, documentId))) throw fileGone();
    runJobsAfterReply();
    return undefined;
  });
}

/** `modelId` diisi hanya bila modelnya diganti, supaya persona tetap bisa disimpan saat model lama sedang tidak aktif. */
export async function savePersonaAction(projectId: string, input: PersonaInput, modelId?: string): Promise<Result> {
  const { workspaceId } = await requireWorkspace();
  const { db, env } = services();
  return attempt(async () => {
    const model = modelId === undefined ? undefined : findModel(modelId);
    if (modelId !== undefined && (!model || !isAvailable(env, model))) {
      throw new UserError("model_unavailable", "Model ini belum tersedia. Pilih model lain.");
    }
    await db.transaction(async (tx) => {
      if (!(await updatePersona(tx, workspaceId, projectId, input))) throw gone();
      if (model && !(await updateProject(tx, workspaceId, projectId, { chatModel: model.id }))) throw gone();
    });
    return undefined;
  });
}

export async function saveAnswerOptionsAction(projectId: string, change: Partial<AnswerOptions>): Promise<Result> {
  const { workspaceId } = await requireWorkspace();
  return attempt(async () => {
    if (!(await updateAnswerOptions(services().db, workspaceId, projectId, change))) throw gone();
    return undefined;
  });
}

export async function saveAccentAction(projectId: string, accentColor: string): Promise<Result> {
  const { workspaceId } = await requireWorkspace();
  return attempt(async () => {
    if (!(await updateProject(services().db, workspaceId, projectId, { accentColor: String(accentColor) }))) throw gone();
    return undefined;
  });
}

/** Mengembalikan key utuh. Untuk sk_, ini satu-satunya kesempatan melihatnya. */
export async function createKeyAction(projectId: string, kind: ApiKeyKind, name: string): Promise<Result<string>> {
  const { workspaceId } = await requireWorkspace();
  return attempt(async () => {
    if (kind !== "pk" && kind !== "sk") throw new UserError("invalid_kind", "Jenis key tidak dikenal.");
    return (await createApiKey(services().db, workspaceId, projectId, { kind, name: String(name) })).secret;
  });
}

export async function revokeKeyAction(projectId: string, keyId: string): Promise<Result> {
  const { workspaceId } = await requireWorkspace();
  return attempt(async () => {
    if (!(await revokeApiKey(services().db, workspaceId, projectId, keyId))) {
      throw new UserError("not_found", "Key ini sudah dicabut.");
    }
    return undefined;
  });
}

export async function saveOriginsAction(projectId: string, origins: string[]): Promise<Result> {
  const { workspaceId } = await requireWorkspace();
  return attempt(async () => {
    if (!(await setAllowedOrigins(services().db, workspaceId, projectId, origins.map(String)))) throw gone();
    return undefined;
  });
}
