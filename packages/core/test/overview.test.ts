import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { createApiKey, revokeApiKey } from "../src/api-keys.ts";
import { conversation, document, message, project as projectTable, usageEvent } from "../src/db/schema/index.ts";
import { getOverview } from "../src/overview.ts";
import { createProject } from "../src/projects.ts";
import { testDb } from "./helpers.ts";

const { db, newWorkspace } = testDb();
/** 24 Desember 2026 pukul 01.00 di Jakarta, masih tanggal 23 menurut UTC. */
const now = new Date("2026-12-23T18:00:00Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);

async function talk(workspaceId: string, projectId: string, at: Date, question: string, answered: boolean) {
  const [row] = await db.insert(conversation).values({ workspaceId, projectId, channel: "web", createdAt: at, lastMessageAt: at }).returning();
  const base = { workspaceId, conversationId: row!.id };
  await db.insert(message).values([
    { ...base, role: "user", content: question, createdAt: at },
    { ...base, role: "assistant", content: "Jawaban", answered, createdAt: new Date(at.getTime() + 1000) },
  ]);
  await db.insert(usageEvent).values({ workspaceId, projectId, model: "m", credits: 1, createdAt: at });
}

test("workspace kosong tetap mendapat tujuh hari bernilai nol", async () => {
  const overview = await getOverview(db, await newWorkspace(), now);
  expect(overview).toMatchObject({ projects: 0, files: 0, filesReady: 0, unanswered: 0, unansweredByProject: [], toInstall: null, recentConversations: [], recentFiles: [] });
  expect(overview.week).toEqual({ conversations: 0, replies: 0 });
  expect(overview.days.map((d) => d.day)).toEqual([
    "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24",
  ]);
});

test("angka dihitung per hari Jakarta, dibanding pekan sebelumnya, dan hanya untuk workspace sendiri", async () => {
  const [mine, other] = [await newWorkspace(), await newWorkspace()];
  const project = await createProject(db, mine, { name: "Kopi" });
  const foreign = await createProject(db, other, { name: "Lain" });
  await talk(mine, project.id, now, "Buka jam berapa?", true);
  await talk(mine, project.id, daysAgo(1), "Bisa bayar kripto?", false);
  await talk(mine, project.id, daysAgo(8), "Pekan lalu?", false);
  await talk(mine, project.id, daysAgo(20), "Sudah lama?", true);
  await talk(other, foreign.id, now, "Rahasia", false);
  const file = { workspaceId: mine, projectId: project.id, kind: "md" as const, size: 1 };
  await db.insert(document).values([
    { ...file, name: "faq.md", sha256: "a", status: "ready", createdAt: daysAgo(2) },
    { ...file, name: "baru.md", sha256: "b", status: "queued", createdAt: now },
  ]);

  const overview = await getOverview(db, mine, now);
  expect(overview).toMatchObject({
    projects: 1,
    files: 2,
    filesReady: 1,
    unanswered: 1,
    unansweredByProject: [{ projectId: project.id, projectName: "Kopi", total: 1 }],
    toInstall: { id: project.id, name: "Kopi" },
    week: { conversations: 2, replies: 2 },
    previousWeek: { conversations: 1, replies: 1 },
  });
  expect(overview.days.slice(-2)).toEqual([
    { day: "2026-12-23", conversations: 1, replies: 1 },
    { day: "2026-12-24", conversations: 1, replies: 1 },
  ]);
  expect(overview.recentConversations.map((c) => [c.projectName, c.firstQuestion])).toEqual([
    ["Kopi", "Buka jam berapa?"],
    ["Kopi", "Bisa bayar kripto?"],
    ["Kopi", "Pekan lalu?"],
    ["Kopi", "Sudah lama?"],
  ]);
  expect(overview.recentFiles.map((f) => f.name)).toEqual(["baru.md", "faq.md"]);
});

test("yang tidak terjawab dirinci per project, dari yang terbanyak", async () => {
  const workspaceId = await newWorkspace();
  const kopi = await createProject(db, workspaceId, { name: "Kopi" });
  const teh = await createProject(db, workspaceId, { name: "Teh" });
  await talk(workspaceId, kopi.id, now, "Bisa bayar kripto?", false);
  await talk(workspaceId, teh.id, now, "Ada matcha?", false);
  await talk(workspaceId, teh.id, daysAgo(1), "Ada oolong?", false);

  const { unanswered, unansweredByProject } = await getOverview(db, workspaceId, now);
  expect(unanswered).toBe(3);
  expect(unansweredByProject.map((row) => [row.projectName, row.total])).toEqual([["Teh", 2], ["Kopi", 1]]);
});

test("project yang ditawarkan untuk dipasang punya file siap dan belum terpasang", async () => {
  const workspaceId = await newWorkspace();
  const kopi = await createProject(db, workspaceId, { name: "Kopi" });
  const teh = await createProject(db, workspaceId, { name: "Teh" });
  const kosong = await createProject(db, workspaceId, { name: "Kosong" });
  const file = { workspaceId, kind: "md" as const, size: 1, status: "ready" as const };
  await db.insert(document).values([
    { ...file, projectId: kopi.id, name: "a.md", sha256: "a", createdAt: daysAgo(3) },
    { ...file, projectId: kopi.id, name: "b.md", sha256: "b", createdAt: daysAgo(3) },
    // Lebih baru, tetapi filenya lebih sedikit.
    { ...file, projectId: teh.id, name: "a.md", sha256: "a", createdAt: now },
    { ...file, projectId: kosong.id, name: "a.md", sha256: "a", status: "failed", createdAt: now },
  ]);
  const offered = async () => (await getOverview(db, workspaceId, now)).toInstall?.name ?? null;
  const install = async (projectId: string) => {
    await db.update(projectTable).set({ allowedOrigins: ["https://contoh.test"] }).where(eq(projectTable.id, projectId));
    return createApiKey(db, workspaceId, projectId, { kind: "pk", name: "Website" });
  };

  expect(await offered()).toBe("Kopi");
  const { key } = await install(kopi.id);
  expect(await offered()).toBe("Teh");
  await install(teh.id);
  expect(await offered()).toBeNull();
  await revokeApiKey(db, workspaceId, kopi.id, key.id);
  expect(await offered()).toBe("Kopi");
});
