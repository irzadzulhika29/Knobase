import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { MAX_PROJECTS } from "../src/limits.ts";
import { persona } from "../src/db/schema/index.ts";
import { getPersona, updatePersona } from "../src/personas.ts";
import { createProject, deleteProject, getProject, listProjects, updateProject } from "../src/projects.ts";
import { testDb } from "./helpers.ts";

const { db, newWorkspace } = testDb();
const cleaned: unknown[] = [];
const queue = { cleanup: async (target: unknown) => void cleaned.push(target) };

test("project baru langsung punya persona default", async () => {
  const ws = await newWorkspace();
  const p = await createProject(db, ws, { name: "  Toko Kopi  " });
  expect(p.name).toBe("Toko Kopi");
  const [row] = await db.select().from(persona).where(eq(persona.projectId, p.id));
  expect(row).toMatchObject({ workspaceId: ws, botName: "Asisten Toko Kopi", avatar: "robot-1" });
  expect(row!.fallbackMessage).not.toBe("");
});

test("avatar tersimpan, dan yang di luar pilihan ditolak", async () => {
  const ws = await newWorkspace();
  const { id } = await createProject(db, ws, { name: "Toko" });
  const current = (await getPersona(db, ws, id))!;
  await updatePersona(db, ws, id, { ...current, avatar: "robot-3" });
  await expect(updatePersona(db, ws, id, { ...current, avatar: "https://jahat.test/x.svg" as "robot-1" })).rejects.toThrow("avatar");
  expect((await getPersona(db, ws, id))!.avatar).toBe("robot-3");
});

test("workspace lain tidak bisa membaca, mengubah, atau menghapus", async () => {
  const [a, b] = [await newWorkspace(), await newWorkspace()];
  const p = await createProject(db, a, { name: "Rahasia" });
  expect(await getProject(db, b, p.id)).toBeNull();
  expect(await updateProject(db, b, p.id, { name: "Dibajak" })).toBeNull();
  expect(await deleteProject({ db, queue }, b, p.id)).toBe(false);
  expect(await listProjects(db, b)).toEqual([]);
  expect((await getProject(db, a, p.id))?.name).toBe("Rahasia");
});

test("jumlah project per workspace dibatasi, juga saat dibuat bersamaan", async () => {
  const ws = await newWorkspace();
  const results = await Promise.allSettled(Array.from({ length: MAX_PROJECTS + 3 }, (_, i) => createProject(db, ws, { name: `P${i}` })));
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(MAX_PROJECTS);
});

test("nama kosong atau terlalu panjang ditolak", async () => {
  const ws = await newWorkspace();
  await expect(createProject(db, ws, { name: "   " })).rejects.toThrow("Nama project");
  await expect(createProject(db, ws, { name: "x".repeat(81) })).rejects.toThrow("Nama project");
});

test("id yang bukan UUID dianggap tidak ada, bukan galat database", async () => {
  const ws = await newWorkspace();
  expect(await getProject(db, ws, "bukan-uuid")).toBeNull();
  expect(await getProject(db, ws, randomUUID())).toBeNull();
});

test("hapus project milik sendiri", async () => {
  const ws = await newWorkspace();
  const p = await createProject(db, ws, { name: "Sementara" });
  expect(await deleteProject({ db, queue }, ws, p.id)).toBe(true);
  expect(await getProject(db, ws, p.id)).toBeNull();
  // Hanya penghapusan yang berhasil yang membuang datanya; percobaan workspace lain di atas tidak.
  expect(cleaned).toEqual([{ workspaceId: ws, projectId: p.id }]);
});
