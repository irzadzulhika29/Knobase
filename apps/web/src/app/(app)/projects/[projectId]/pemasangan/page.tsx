import { listApiKeys } from "@knobase/core/api-keys";
import type { Metadata } from "next";
import { services } from "@/lib/server";
import { requireProject } from "@/lib/session";
import { InstallView } from "./install-view";

export const metadata: Metadata = { title: "API & Pemasangan" };

export default async function InstallPage({ params }: PageProps<"/projects/[projectId]/pemasangan">) {
  const { db, env } = services();
  const { workspaceId, project } = await requireProject((await params).projectId);
  const keys = await listApiKeys(db, workspaceId, project.id);
  return (
    <InstallView
      key={project.id}
      projectId={project.id}
      apiUrl={env.API_URL.replace(/\/+$/, "")}
      accentColor={project.accentColor}
      origins={project.allowedOrigins}
      keys={keys.map(({ id, kind, name, display, createdAt, lastUsedAt }) => ({
        id,
        kind,
        name,
        display,
        createdAt: createdAt.toISOString(),
        lastUsedAt: lastUsedAt?.toISOString() ?? null,
      }))}
    />
  );
}
