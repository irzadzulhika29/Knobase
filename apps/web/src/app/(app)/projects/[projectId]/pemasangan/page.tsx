import { listApiKeys } from "@knobase/core/api-keys";
import { getPersona } from "@knobase/core/personas";
import type { Metadata } from "next";
import { SegmentLinks } from "@/components/segments";
import { PageHeader } from "@/components/sheet";
import { services } from "@/lib/server";
import { requireProject } from "@/lib/session";
import { ApiPath } from "./api-path";
import type { KeyRow } from "./keys";
import { WidgetPath } from "./widget-path";

export const metadata: Metadata = { title: "API & Pemasangan" };

export default async function InstallPage({ params, searchParams }: PageProps<"/projects/[projectId]/pemasangan">) {
  const { db, env } = services();
  const { workspaceId, project } = await requireProject((await params).projectId);
  const coding = (await searchParams).jalur === "api";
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
  const href = `/projects/${project.id}/pemasangan`;

  return (
    <>
      <PageHeader
        title="API & Pemasangan"
        description="Widget dan API menjawab dari file yang sama dan boleh dipakai bersamaan. WhatsApp dan Instagram segera hadir."
        actions={
          <SegmentLinks
            label="Cara memakai chatbot"
            items={[
              { href, name: "Widget siap pakai", active: !coding },
              { href: `${href}?jalur=api`, name: "Ngoding sendiri", active: coding },
            ]}
          />
        }
      />
      {coding ? (
        <ApiPath key={project.id} projectId={project.id} apiUrl={apiUrl} keys={rows.filter((row) => row.kind === "sk")} />
      ) : (
        <WidgetPath
          key={project.id}
          projectId={project.id}
          apiUrl={apiUrl}
          accentColor={project.accentColor}
          origins={project.allowedOrigins}
          keys={rows.filter((row) => row.kind === "pk")}
          bot={{ botName: persona?.botName ?? project.name, greeting: persona?.greeting ?? "", suggestions: persona?.suggestions ?? [] }}
        />
      )}
    </>
  );
}
