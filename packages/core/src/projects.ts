import { and, count, desc, eq, getTableColumns, sql } from "drizzle-orm";
import type { Db, Tx } from "./db/client.ts";
import { document, persona, project } from "./db/schema/index.ts";
import type { CleanupQueue } from "./documents.ts";
import { isUuid, UserError } from "./errors.ts";
import { MAX_PROJECTS } from "./limits.ts";

export type Project = typeof project.$inferSelect;
export type ProjectPatch = Partial<Pick<Project, "name" | "chatModel" | "accentColor">>;

function cleanName(name: string): string {
  const value = name.trim();
  if (value.length < 1 || value.length > 80) {
    throw new UserError("invalid_name", "Nama project harus 1 sampai 80 karakter.");
  }
  return value;
}

/** Warna widget project baru. Pemilik bisa menggantinya di halaman Pemasangan. */
const ACCENT = "#56E16C";

const owned = (workspaceId: string, projectId: string) =>
  and(eq(project.id, projectId), eq(project.workspaceId, workspaceId));

export async function createProject(db: Db, workspaceId: string, input: { name: string }): Promise<Project> {
  const name = cleanName(input.name);
  return db.transaction(async (tx) => {
    // Permintaan bersamaan tidak boleh melewati batasnya.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`project:${workspaceId}`}))`);
    const [total] = await tx.select({ n: count() }).from(project).where(eq(project.workspaceId, workspaceId));
    if (total!.n >= MAX_PROJECTS) throw new UserError("too_many_projects", `Satu workspace maksimal ${MAX_PROJECTS} project.`);
    const [row] = await tx.insert(project).values({ workspaceId, name, accentColor: ACCENT }).returning();
    await tx.insert(persona).values({
      projectId: row!.id,
      workspaceId,
      botName: `Asisten ${name}`.slice(0, 60),
      greeting: "Halo! Ada yang bisa saya bantu?",
      fallbackMessage: "Maaf, saya belum menemukan jawabannya.",
    });
    return row!;
  });
}

export async function listProjects(db: Db, workspaceId: string) {
  return db
    .select({ ...getTableColumns(project), documentCount: count(document.id) })
    .from(project)
    .leftJoin(document, eq(document.projectId, project.id))
    .where(eq(project.workspaceId, workspaceId))
    .groupBy(project.id)
    .orderBy(desc(project.createdAt));
}

export async function getProject(db: Db, workspaceId: string, projectId: string): Promise<Project | null> {
  if (!isUuid(projectId)) return null;
  const [row] = await db.select().from(project).where(owned(workspaceId, projectId));
  return row ?? null;
}

export async function updateProject(db: Db | Tx, workspaceId: string, projectId: string, patch: ProjectPatch) {
  if (!isUuid(projectId)) return null;
  const { name, chatModel, accentColor } = patch;
  if (accentColor !== undefined && !/^#[0-9a-f]{6}$/i.test(accentColor)) {
    throw new UserError("invalid_color", "Warna harus berformat #RRGGBB.");
  }
  const [row] = await db
    .update(project)
    .set({ chatModel, accentColor, name: name === undefined ? undefined : cleanName(name), updatedAt: new Date() })
    .where(owned(workspaceId, projectId))
    .returning();
  return row ?? null;
}

export async function deleteProject(
  { db, queue }: { db: Db; queue: CleanupQueue },
  workspaceId: string,
  projectId: string,
): Promise<boolean> {
  if (!isUuid(projectId)) return false;
  return db.transaction(async (tx) => {
    const rows = await tx.delete(project).where(owned(workspaceId, projectId)).returning({ id: project.id });
    if (rows.length === 0) return false;
    await queue.cleanup({ workspaceId, projectId }, tx);
    return true;
  });
}
