import { getConversationMessages } from "@knobase/core/conversations";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BotBubble, UnansweredNote, UserBubble } from "@/components/bubble";
import { Markdown } from "@/components/markdown";
import { Sheet, SheetBody, Toolbar } from "@/components/sheet";
import { Sources } from "@/components/sources";
import { formatDateTime } from "@/lib/format";
import { services } from "@/lib/server";
import { requireProject } from "@/lib/session";

export const metadata: Metadata = { title: "Isi percakapan" };

export default async function ConversationPage({ params }: PageProps<"/projects/[projectId]/percakapan/[conversationId]">) {
  const { projectId, conversationId } = await params;
  const { workspaceId, project } = await requireProject(projectId);
  const messages = await getConversationMessages(services().db, workspaceId, project.id, conversationId);
  if (messages.length === 0) notFound();

  return (
    <>
      <Toolbar>
        <Link href={`/projects/${project.id}/percakapan`} className="flex h-11 items-center gap-2 font-medium text-accent-deep">
          <ArrowLeft className="size-5" aria-hidden="true" />
          Semua percakapan
        </Link>
      </Toolbar>
      <Sheet title="Isi percakapan" description={`Dimulai ${formatDateTime(messages[0]!.createdAt)}`}>
        <SheetBody className="max-w-3xl">
          <ol className="space-y-4">
            {messages.map((message) => (
              <li key={message.id}>
                <span className="sr-only">{message.role === "user" ? "Pengunjung" : "Bot"}:</span>
                {message.role === "user" ? (
                  <UserBubble>{message.content}</UserBubble>
                ) : (
                  <BotBubble>
                    <Markdown>{message.content}</Markdown>
                    {message.sources && <Sources sources={message.sources} />}
                    {message.answered === false && <UnansweredNote />}
                    {message.answered === null && (
                      <p className="mt-2 border-t border-line pt-2 text-[13px] text-muted">Pengunjung pergi sebelum jawaban selesai.</p>
                    )}
                  </BotBubble>
                )}
              </li>
            ))}
          </ol>
        </SheetBody>
      </Sheet>
    </>
  );
}
