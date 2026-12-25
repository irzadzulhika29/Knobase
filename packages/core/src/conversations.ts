import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { Db } from "./db/client.ts";
import { conversation, message } from "./db/schema/index.ts";
import { isUuid } from "./errors.ts";

const PAGE_SIZE = 30;

export async function listConversations(
  db: Db,
  workspaceId: string,
  projectId: string,
  { page = 1, unansweredOnly = false } = {},
) {
  if (!isUuid(projectId)) return { rows: [], hasMore: false };
  const inConversation = sql`${message.conversationId} = ${conversation.id}`;
  const unanswered = sql<number>`(select count(*)::int from ${message} where ${inConversation} and ${message.answered} = false)`;
  const rows = await db
    .select({
      id: conversation.id,
      channel: conversation.channel,
      lastMessageAt: conversation.lastMessageAt,
      firstQuestion: sql<string>`(select ${message.content} from ${message} where ${inConversation} order by ${message.createdAt} limit 1)`,
      messageCount: sql<number>`(select count(*)::int from ${message} where ${inConversation})`,
      unanswered,
    })
    .from(conversation)
    .where(
      and(
        eq(conversation.workspaceId, workspaceId),
        eq(conversation.projectId, projectId),
        unansweredOnly ? sql`${unanswered} > 0` : undefined,
      ),
    )
    .orderBy(desc(conversation.lastMessageAt))
    .limit(PAGE_SIZE + 1)
    .offset((Math.max(1, page) - 1) * PAGE_SIZE);
  return { rows: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

export async function getConversationMessages(db: Db, workspaceId: string, projectId: string, conversationId: string) {
  if (!isUuid(projectId) || !isUuid(conversationId)) return [];
  return db
    .select({
      id: message.id,
      role: message.role,
      content: message.content,
      sources: message.sources,
      answered: message.answered,
      createdAt: message.createdAt,
    })
    .from(message)
    .innerJoin(conversation, eq(conversation.id, message.conversationId))
    .where(
      and(
        eq(conversation.id, conversationId),
        eq(conversation.projectId, projectId),
        eq(conversation.workspaceId, workspaceId),
      ),
    )
    .orderBy(asc(message.createdAt));
}
