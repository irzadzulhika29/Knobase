import { isAvailable, MODEL_CATALOG } from "@knobase/core/ai/catalog";
import { getPersona } from "@knobase/core/personas";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatPanel } from "@/components/chat-panel";
import { PageHeader } from "@/components/sheet";
import { SimulationNote } from "@/components/simulation-note";
import { services } from "@/lib/server";
import { requireProject } from "@/lib/session";
import { ModelPicker } from "./model-picker";

export const metadata: Metadata = { title: "Playground" };

export default async function PlaygroundPage({ params }: PageProps<"/projects/[projectId]/playground">) {
  const { db, env } = services();
  const { workspaceId, project } = await requireProject((await params).projectId);
  const persona = (await getPersona(db, workspaceId, project.id)) ?? notFound();
  const models = MODEL_CATALOG.map((model) => ({ ...model, available: isAvailable(env, model) }));

  return (
    <>
      <PageHeader title="Playground" description="Tanyakan hal yang biasa ditanyakan pelanggan, termasuk yang tidak ada di file." />
      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <ChatPanel
          key={project.id}
          projectId={project.id}
          botName={persona.botName}
          greeting={persona.greeting}
          suggestions={persona.suggestions}
          note={<SimulationNote env={env} className="mx-5 mt-4" />}
          className="h-[min(640px,75dvh)] xl:h-[max(480px,calc(100dvh-15rem))] xl:flex-1"
        />
        <ModelPicker key={project.chatModel} projectId={project.id} models={models} current={project.chatModel} />
      </div>
    </>
  );
}
