import { listApiKeys } from "@knobase/core/api-keys";
import { avatarUrl, DEFAULT_AVATAR } from "@knobase/core/avatars";
import { getPersona } from "@knobase/core/personas";
import type { Metadata } from "next";
import { SegmentLinks } from "@/components/segments";
import { PageHeader } from "@/components/sheet";
import { services } from "@/lib/server";
import { requireProject } from "@/lib/session";
import { ApiPath } from "./api-path";
import { COMING_SOON, ComingSoon } from "./coming-soon";
import type { KeyRow } from "./keys";
import { PATHS, PATHS_LAYOUT } from "./paths";
import { WidgetPath } from "./widget-path";

export const metadata: Metadata = { title: "API & Pemasangan" };

export default async function InstallPage({ params, searchParams }: PageProps<"/projects/[projectId]/pemasangan">) {
  const { project, workspaceId } = await requireProject((await params).projectId);
  const { jalur } = await searchParams;
  const path = PATHS.find(({ id }) => id === jalur)?.id ?? "widget";
  const channel = COMING_SOON[path];
  const href = `/projects/${project.id}/pemasangan`;

  return (
    <>
      <PageHeader
        title="API & Pemasangan"
        actions={
          <SegmentLinks
            label="Cara memakai chatbot"
            className={PATHS_LAYOUT}
            items={PATHS.map(({ id, name }) => ({ href: id === "widget" ? href : `${href}?jalur=${id}`, name, active: id === path }))}
          />
        }
      />
      {channel ? <ComingSoon channel={channel} widgetHref={href} /> : <Install project={project} workspaceId={workspaceId} coding={path === "api"} />}
    </>
  );
}

type InstallProps = Awaited<ReturnType<typeof requireProject>> & { coding: boolean };

async function Install({ project, workspaceId, coding }: InstallProps) {
  const { db, env } = services();
  const [keys, persona] = await Promise.all([listApiKeys(db, workspaceId, project.id), getPersona(db, workspaceId, project.id)]);
  const rows = keys.map(
    ({ id, kind, name, display, createdAt, lastUsedAt }): KeyRow => ({
      id,
      kind,
      name,
      display,
      createdAt: createdAt.toISOString(),
      lastUsedAt: lastUsedAt?.toISOString() ?? null,
    }),
  );
  const apiUrl = env.API_URL.replace(/\/+$/, "");

  return coding ? (
    <ApiPath key={project.id} projectId={project.id} apiUrl={apiUrl} keys={rows.filter((row) => row.kind === "sk")} />
  ) : (
    <WidgetPath
      key={project.id}
      projectId={project.id}
      apiUrl={apiUrl}
      accentColor={project.accentColor}
      origins={project.allowedOrigins}
      keys={rows.filter((row) => row.kind === "pk")}
      bot={{
        botName: persona?.botName ?? project.name,
        avatarUrl: avatarUrl(env, persona?.avatar ?? DEFAULT_AVATAR),
        greeting: persona?.greeting ?? "",
        suggestions: persona?.suggestions ?? [],
      }}
    />
  );
}
