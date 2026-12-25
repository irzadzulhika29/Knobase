import { getPersona } from "@knobase/core/personas";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SimulationNote } from "@/components/simulation-note";
import { modelOptions } from "@/lib/models";
import { services } from "@/lib/server";
import { requireProject } from "@/lib/session";
import { PersonaEditor } from "./persona-editor";

export const metadata: Metadata = { title: "Persona" };

export default async function PersonaPage({ params }: PageProps<"/projects/[projectId]/persona">) {
  const { db, env } = services();
  const { workspaceId, project } = await requireProject((await params).projectId);
  const { projectId, workspaceId: _, updatedAt: __, ...persona } = (await getPersona(db, workspaceId, project.id)) ?? notFound();
  return (
    <PersonaEditor
      key={projectId}
      projectId={projectId}
      saved={persona}
      savedModel={project.chatModel}
      models={modelOptions()}
      note={<SimulationNote env={env} className="mx-5 mt-4" />}
    />
  );
}
