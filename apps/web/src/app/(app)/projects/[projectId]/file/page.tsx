import { listDocuments } from "@knobase/core/documents";
import type { Metadata } from "next";
import { toFileRow } from "@/lib/documents";
import { services } from "@/lib/server";
import { requireProject } from "@/lib/session";
import { FileLibrary } from "./file-library";

export const metadata: Metadata = { title: "File" };

export default async function FilesPage({ params }: PageProps<"/projects/[projectId]/file">) {
  const { workspaceId, project } = await requireProject((await params).projectId);
  const { db, store } = services();
  const documents = await listDocuments(db, workspaceId, project.id);
  return (
    <FileLibrary key={project.id} projectId={project.id} initial={documents.map(toFileRow)} direct={Boolean(store.uploadUrl)} />
  );
}
