import { avatarUrl } from "@knobase/core/avatars";
import { getPersona } from "@knobase/core/personas";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/sheet";
import { SimulationNote } from "@/components/simulation-note";
import { modelOptions } from "@/lib/models";
import { services } from "@/lib/server";
import { requireProject, requireWorkspace } from "@/lib/session";
import { PlaygroundChat } from "./playground-chat";

export const metadata: Metadata = { title: "Playground" };

export default async function PlaygroundPage({ params }: PageProps<"/projects/[projectId]/playground">) {
  const { db, env } = services();
  const { projectId } = await params;
  const { workspaceId } = await requireWorkspace();
  const [{ project }, persona] = await Promise.all([requireProject(projectId), getPersona(db, workspaceId, projectId)]);
  const { botName, avatar, greeting, suggestions, tone, answerLength, language, showSources } = persona ?? notFound();

  return (
    <>
      <PageHeader title="Playground" description="Tanyakan hal yang biasa ditanyakan pelanggan, termasuk yang tidak ada di file." />
      <PlaygroundChat
        key={project.id}
        projectId={project.id}
        bot={{ botName, avatarUrl: avatarUrl(env, avatar), greeting, suggestions }}
        answers={{ tone, answerLength, language, showSources }}
        models={modelOptions()}
        savedModel={project.chatModel}
        intro={<SimulationNote env={env} />}
      />
    </>
  );
}
