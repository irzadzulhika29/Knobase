import { getConversationMessages } from "@knobase/core/conversations";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BotBubble, UnansweredNote, UserBubble } from "@/components/bubble";
import { Markdown } from "@/components/markdown";
import { Sheet, SheetBody } from "@/components/sheet";
import { Sources } from "@/components/sources";
import { formatDateTime } from "@/lib/format";
import { services } from "@/lib/server";
import { requireProject, requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Isi percakapan" };

export default async function ConversationPage({ params }: PageProps<"/projects/[projectId]/percakapan/[conversationId]">) {
  const { projectId, conversationId } = await params;
  const { workspaceId } = await requireWorkspace();
  const [{ project }, messages] = await Promise.all([
    requireProject(projectId),
    getConversationMessages(services().db, workspaceId, projectId, conversationId),
  ]);
  if (messages.length === 0) notFound();

  return (
      <Sheet
        title="Isi percakapan"
        description={`Dimulai ${formatDateTime(messages[0]!.createdAt)}`}
        back={{ href: `/projects/${project.id}/percakapan`, label: "Semua percakapan" }}
      >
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
                    {message.answered === false && <UnansweredNote projectId={project.id} />}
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
  );
}
