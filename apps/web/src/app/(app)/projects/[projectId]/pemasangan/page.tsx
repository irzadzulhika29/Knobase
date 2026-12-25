import { listApiKeys } from "@knobase/core/api-keys";
import { getPersona } from "@knobase/core/personas";
import type { Metadata } from "next";
import Link from "next/link";
import { Braces, Check, type IconType, MessageCircle } from "@/components/icons";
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
      <PageHeader title="API & Pemasangan" description="Pilih cara memakai chatbot ini. Keduanya menjawab dari file yang sama dan boleh dipakai bersamaan." />
      <nav aria-label="Cara memakai chatbot" className="grid gap-3 sm:grid-cols-2 sm:gap-5">
        <PathLink href={href} active={!coding} icon={MessageCircle} title="Widget siap pakai" text="Ikon chat di kanan bawah websitemu. Cukup tempel satu baris kode." />
        <PathLink href={`${href}?jalur=api`} active={coding} icon={Braces} title="Ngoding sendiri" text="Endpoint, API key, dokumentasi, dan perintah untuk AI agent." />
      </nav>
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

function PathLink({ href, active, icon: Icon, title, text }: { href: string; active: boolean; icon: IconType; title: string; text: string }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={`flex items-start gap-4 rounded-card bg-surface p-4 shadow-card transition-shadow md:p-5 ${active ? "ring-2 ring-accent-deep" : "hover:ring-1 hover:ring-rule"}`}
    >
      <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-xl ${active ? "bg-accent text-on-accent" : "bg-accent-soft text-accent-deep"}`}>
        <Icon className="size-[22px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg leading-tight font-bold">{title}</span>
        <span className="mt-1 block text-sm text-muted">{text}</span>
      </span>
      {active && <Check className="size-5 shrink-0 text-accent-deep" aria-hidden="true" />}
    </Link>
  );
}
