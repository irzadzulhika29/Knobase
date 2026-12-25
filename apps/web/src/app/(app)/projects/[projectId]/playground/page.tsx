import { isAvailable, MODEL_CATALOG } from "@knobase/core/ai/catalog";
import { getPersona } from "@knobase/core/personas";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatPanel } from "@/components/chat-panel";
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
    <div className="flex grow flex-col gap-3.5 pt-3.5 lg:min-h-0 lg:pl-5 xl:flex-row">
      <h1 className="sr-only">Playground</h1>
      <ChatPanel
        key={project.id}
        projectId={project.id}
        botName={persona.botName}
        greeting={persona.greeting}
        suggestions={persona.suggestions}
        note={<SimulationNote env={env} className="mx-5 mt-4" />}
        className="h-[min(640px,75dvh)] lg:rounded-tl-lg xl:h-auto xl:flex-1"
      />
      <ModelPicker key={project.chatModel} projectId={project.id} models={models} current={project.chatModel} />
    </div>
  );
}
