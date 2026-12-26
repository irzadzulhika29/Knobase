import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { AVATAR_IDS } from "./avatars.ts";
import type { Db, Tx } from "./db/client.ts";
import { persona } from "./db/schema/index.ts";
import { isUuid, UserError } from "./errors.ts";

export type Persona = typeof persona.$inferSelect;

const text = (label: string, max: number, min = 0) =>
  z
    .string()
    .trim()
    .min(min, `${label} wajib diisi.`)
    .max(max, `${label} maksimal ${max} karakter.`);

export const personaInput = z.object({
  botName: text("Nama bot", 60, 1),
  avatar: z.enum(AVATAR_IDS, "Pilih salah satu avatar yang tersedia."),
  instructions: text("Peran dan instruksi", 4000),
  tone: z.enum(["ramah", "formal", "santai"]),
  answerLength: z.enum(["ringkas", "sedang", "lengkap"]),
  language: z.enum(["ikuti", "id", "en"]),
  greeting: text("Sapaan awal", 300, 1),
  suggestions: z.array(text("Contoh pertanyaan", 80, 1)).max(4, "Contoh pertanyaan maksimal 4."),
  fallbackMessage: text('Kalimat "tidak tahu"', 500, 1),
  contact: text("Kontak", 200),
  showSources: z.boolean(),
});
export type PersonaInput = z.infer<typeof personaInput>;

/** Bagian persona yang juga bisa diubah langsung dari playground. */
export const answerOptions = personaInput.pick({ tone: true, answerLength: true, language: true, showSources: true });
export type AnswerOptions = z.infer<typeof answerOptions>;

const owned = (workspaceId: string, projectId: string) =>
  and(eq(persona.projectId, projectId), eq(persona.workspaceId, workspaceId));

export async function getPersona(db: Db, workspaceId: string, projectId: string): Promise<Persona | null> {
  if (!isUuid(projectId)) return null;
  const [row] = await db.select().from(persona).where(owned(workspaceId, projectId));
  return row ?? null;
}

export const updatePersona = (db: Db | Tx, workspaceId: string, projectId: string, input: PersonaInput) =>
  save(db, workspaceId, projectId, personaInput, input);

export const updateAnswerOptions = (db: Db, workspaceId: string, projectId: string, input: Partial<AnswerOptions>) =>
  save(db, workspaceId, projectId, answerOptions.partial(), input);

async function save(db: Db | Tx, workspaceId: string, projectId: string, schema: z.ZodType<Partial<PersonaInput>>, input: unknown) {
  if (!isUuid(projectId)) return null;
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new UserError("invalid_persona", parsed.error.issues[0]!.message);
  const [row] = await db
    .update(persona)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(owned(workspaceId, projectId))
    .returning();
  return row ?? null;
}
