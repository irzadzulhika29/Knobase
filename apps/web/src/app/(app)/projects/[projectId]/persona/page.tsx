import { AVATARS, avatarUrl } from "@knobase/core/avatars";
import { getPersona } from "@knobase/core/personas";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SimulationNote } from "@/components/simulation-note";
import { modelOptions } from "@/lib/models";
import { services } from "@/lib/server";
import { requireProject, requireWorkspace } from "@/lib/session";
import { PersonaEditor } from "./persona-editor";

export const metadata: Metadata = { title: "Persona" };

export default async function PersonaPage({ params }: PageProps<"/projects/[projectId]/persona">) {
  const { db, env } = services();
  const { projectId: id } = await params;
  const { workspaceId: owner } = await requireWorkspace();
  const [{ project }, found] = await Promise.all([requireProject(id), getPersona(db, owner, id)]);
  const { projectId, workspaceId: _, updatedAt: __, ...persona } = found ?? notFound();
  return (
    <PersonaEditor
      key={projectId}
      projectId={projectId}
      saved={persona}
      avatars={AVATARS.map((item) => ({ ...item, url: avatarUrl(env, item.id) }))}
      savedModel={project.chatModel}
      models={modelOptions()}
      intro={<SimulationNote env={env} />}
    />
  );
}
