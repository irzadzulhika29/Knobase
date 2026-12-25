import { isAvailable, MODEL_CATALOG } from "@knobase/core/ai/catalog";
import { getPersona } from "@knobase/core/personas";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatPanel } from "@/components/chat-panel";
import { PageHeader } from "@/components/sheet";
import { SimulationNote } from "@/components/simulation-note";
import { services } from "@/lib/server";
import { requireProject } from "@/lib/session";
import { AnswerOptions } from "./answer-options";
import { ModelPicker } from "./model-picker";

export const metadata: Metadata = { title: "Playground" };

export default async function PlaygroundPage({ params }: PageProps<"/projects/[projectId]/playground">) {
  const { db, env } = services();
  const { workspaceId, project } = await requireProject((await params).projectId);
  const persona = (await getPersona(db, workspaceId, project.id)) ?? notFound();
  const { tone, answerLength, language, showSources } = persona;
  const models = MODEL_CATALOG.map((model) => ({ ...model, available: isAvailable(env, model) }));

  return (
    <>
      <PageHeader title="Playground" description="Tanyakan hal yang biasa ditanyakan pelanggan, termasuk yang tidak ada di file." />
      <ChatPanel
        key={project.id}
        projectId={project.id}
        botName={persona.botName}
        greeting={persona.greeting}
        suggestions={persona.suggestions}
        note={<SimulationNote env={env} className="mx-5 mt-4" />}
        tools={
          <>
            <AnswerOptions projectId={project.id} saved={{ tone, answerLength, language, showSources }} />
            <ModelPicker projectId={project.id} models={models} current={project.chatModel} />
          </>
        }
        className="h-[max(440px,calc(100dvh-15.5rem))]"
      />
    </>
  );
}
