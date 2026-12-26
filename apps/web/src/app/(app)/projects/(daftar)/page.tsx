import { findModel } from "@knobase/core/ai/catalog";
import { listProjects } from "@knobase/core/projects";
import type { Metadata } from "next";
import { services } from "@/lib/server";
import { requireWorkspace } from "@/lib/session";
import { ProjectList } from "../project-list";

export const metadata: Metadata = { title: "Semua project" };

export default async function ProjectsPage() {
  const { workspaceId } = await requireWorkspace();
  const projects = await listProjects(services().db, workspaceId);
  return (
    <ProjectList
      projects={projects.map((p) => ({
        id: p.id,
        name: p.name,
        files: p.documentCount,
        model: findModel(p.chatModel)?.label ?? p.chatModel,
        createdAt: p.createdAt.toISOString(),
      }))}
    />
  );
}
