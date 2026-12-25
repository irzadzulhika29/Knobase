import { getPersona } from "@knobase/core/personas";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/sheet";
import { SimulationNote } from "@/components/simulation-note";
import { modelOptions } from "@/lib/models";
import { services } from "@/lib/server";
import { requireProject } from "@/lib/session";
import { PlaygroundChat } from "./playground-chat";

export const metadata: Metadata = { title: "Playground" };

export default async function PlaygroundPage({ params }: PageProps<"/projects/[projectId]/playground">) {
  const { db, env } = services();
  const { workspaceId, project } = await requireProject((await params).projectId);
  const persona = (await getPersona(db, workspaceId, project.id)) ?? notFound();
  const { botName, greeting, suggestions, tone, answerLength, language, showSources } = persona;

  return (
    <>
      <PageHeader title="Playground" description="Tanyakan hal yang biasa ditanyakan pelanggan, termasuk yang tidak ada di file." />
      <PlaygroundChat
        key={project.id}
        projectId={project.id}
        bot={{ botName, greeting, suggestions }}
        answers={{ tone, answerLength, language, showSources }}
        models={modelOptions()}
        savedModel={project.chatModel}
        note={<SimulationNote env={env} className="mx-5 mt-4" />}
      />
    </>
  );
}
