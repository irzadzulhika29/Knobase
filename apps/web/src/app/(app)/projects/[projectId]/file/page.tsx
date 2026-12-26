import { listDocuments } from "@knobase/core/documents";
import type { Metadata } from "next";
import { toFileRow } from "@/lib/documents";
import { services } from "@/lib/server";
import { requireProject, requireWorkspace } from "@/lib/session";
import { FileLibrary } from "./file-library";

export const metadata: Metadata = { title: "File" };

export default async function FilesPage({ params }: PageProps<"/projects/[projectId]/file">) {
  const { projectId } = await params;
  const { workspaceId } = await requireWorkspace();
  const { db, store } = services();
  const [{ project }, documents] = await Promise.all([requireProject(projectId), listDocuments(db, workspaceId, projectId)]);
  return (
    <FileLibrary key={project.id} projectId={project.id} initial={documents.map(toFileRow)} direct={Boolean(store.uploadUrl)} />
  );
}
