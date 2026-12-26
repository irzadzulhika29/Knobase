import "server-only";
import { ensureWorkspace } from "@knobase/core/auth";
import { getProject } from "@knobase/core/projects";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { services } from "./server";

/** `null` bila belum masuk. Dipakai route API yang harus membalas 401, bukan mengalihkan. */
export const getWorkspace = cache(async () => {
  const { auth, db } = services();
  const current = await auth.api.getSession({ headers: await headers() });
  if (!current) return null;
  const { user } = current;
  return {
    userId: user.id,
    userName: user.name,
    email: user.email,
    workspaceId: await ensureWorkspace(db, user.id),
  };
});

export async function requireWorkspace() {
  return (await getWorkspace()) ?? redirect("/masuk");
}

/** Untuk halaman masuk dan daftar. */
export async function requireGuest() {
  if (await getWorkspace()) redirect("/ringkasan");
}

export const requireProject = cache(async (projectId: string) => {
  const { workspaceId } = await requireWorkspace();
  const project = (await getProject(services().db, workspaceId, projectId)) ?? notFound();
  return { workspaceId, project };
});
