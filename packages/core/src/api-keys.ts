import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, isNull, lt, or } from "drizzle-orm";
import type { Db } from "./db/client.ts";
import { apiKey, project } from "./db/schema/index.ts";
import { isUuid, UserError } from "./errors.ts";
import { getProject } from "./projects.ts";

export type ApiKeyKind = "pk" | "sk";
export type ApiKey = Omit<typeof apiKey.$inferSelect, "hash">;

const hashOf = (key: string) => createHash("sha256").update(key).digest("hex");
const PUBLIC_COLUMNS = {
  id: apiKey.id,
  workspaceId: apiKey.workspaceId,
  projectId: apiKey.projectId,
  kind: apiKey.kind,
  name: apiKey.name,
  display: apiKey.display,
  createdAt: apiKey.createdAt,
  lastUsedAt: apiKey.lastUsedAt,
  revokedAt: apiKey.revokedAt,
};

/** `secret` hanya dikembalikan di sini. Untuk sk_, yang tersimpan hanya hash-nya. */
export async function createApiKey(
  db: Db,
  workspaceId: string,
  projectId: string,
  input: { kind: ApiKeyKind; name: string },
): Promise<{ key: ApiKey; secret: string }> {
  if (!(await getProject(db, workspaceId, projectId))) throw new UserError("not_found", "Project tidak ditemukan.");
  const name = input.name.trim();
  if (!name || name.length > 60) throw new UserError("invalid_name", "Nama key harus 1 sampai 60 karakter.");
  const secret = `${input.kind}_${randomBytes(24).toString("base64url")}`;
  const [key] = await db
    .insert(apiKey)
    .values({
      workspaceId,
      projectId,
      kind: input.kind,
      name,
      hash: hashOf(secret),
      display: input.kind === "pk" ? secret : `${secret.slice(0, 7)}…${secret.slice(-4)}`,
    })
    .returning(PUBLIC_COLUMNS);
  return { key: key!, secret };
}

export async function listApiKeys(db: Db, workspaceId: string, projectId: string): Promise<ApiKey[]> {
  if (!isUuid(projectId)) return [];
  return db
    .select(PUBLIC_COLUMNS)
    .from(apiKey)
    .where(and(eq(apiKey.workspaceId, workspaceId), eq(apiKey.projectId, projectId), isNull(apiKey.revokedAt)))
    .orderBy(desc(apiKey.createdAt));
}

export async function revokeApiKey(db: Db, workspaceId: string, projectId: string, keyId: string): Promise<boolean> {
  if (!isUuid(projectId) || !isUuid(keyId)) return false;
  const rows = await db
    .update(apiKey)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(apiKey.id, keyId),
        eq(apiKey.workspaceId, workspaceId),
        eq(apiKey.projectId, projectId),
        isNull(apiKey.revokedAt),
      ),
    )
    .returning({ id: apiKey.id });
  return rows.length === 1;
}

/** Pencarian memakai hash, jadi waktu pencocokan tidak membocorkan isi key. */
export async function verifyApiKey(db: Db, projectId: string, secret: string) {
  if (!isUuid(projectId) || !/^[ps]k_[\w-]{32}$/.test(secret)) return null;
  const [row] = await db
    .select({
      keyId: apiKey.id,
      kind: apiKey.kind,
      workspaceId: apiKey.workspaceId,
      projectId: apiKey.projectId,
      allowedOrigins: project.allowedOrigins,
    })
    .from(apiKey)
    .innerJoin(project, eq(project.id, apiKey.projectId))
    .where(and(eq(apiKey.hash, hashOf(secret)), eq(apiKey.projectId, projectId), isNull(apiKey.revokedAt)));
  if (!row) return null;
  // Cukup akurat per menit, supaya tidak menulis ke database di setiap pesan.
  await db
    .update(apiKey)
    .set({ lastUsedAt: new Date() })
    .where(
      and(
        eq(apiKey.id, row.keyId),
        or(isNull(apiKey.lastUsedAt), lt(apiKey.lastUsedAt, new Date(Date.now() - 60_000))),
      ),
    );
  return row;
}

/** Menerima "toko.com" atau "https://toko.com/halaman" dan menyimpan origin-nya saja. */
export function normalizeOrigin(value: string): string {
  const raw = value.trim();
  const isLocal = /^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(raw);
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `${isLocal ? "http" : "https"}://${raw}`);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname || url.hostname.includes("*")) throw new Error();
    return url.origin;
  } catch {
    throw new UserError("invalid_origin", `Domain tidak valid: ${raw || "(kosong)"}. Contoh: https://tokosaya.com`);
  }
}

export async function setAllowedOrigins(db: Db, workspaceId: string, projectId: string, origins: string[]) {
  if (!isUuid(projectId)) return null;
  const clean = [...new Set(origins.map(normalizeOrigin))];
  if (clean.length > 20) throw new UserError("too_many_origins", "Maksimal 20 domain per project.");
  const [row] = await db
    .update(project)
    .set({ allowedOrigins: clean, updatedAt: new Date() })
    .where(and(eq(project.id, projectId), eq(project.workspaceId, workspaceId)))
    .returning();
  return row ?? null;
}
