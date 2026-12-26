import { and, asc, count, desc, eq, gte, sql, type SQL } from "drizzle-orm";
import type { Db } from "./db/client.ts";
import { apiKey, conversation, document, message, project, usageEvent } from "./db/schema/index.ts";

const DAY = 86_400_000;
const TIME_ZONE = "Asia/Jakarta";
const RECENT = 4;
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });

export type DayCount = { day: string; conversations: number; replies: number };

/** Isi halaman Ringkasan: pekan ini dibanding pekan sebelumnya, dan yang terbaru dari semua project. */
export async function getOverview(db: Db, workspaceId: string, now = new Date()) {
  const dayKeys = Array.from({ length: 14 }, (_, i) => dayFormat.format(now.getTime() - (13 - i) * DAY));
  const midnight = (day: string) => new Date(`${day}T00:00:00+07:00`);
  const since = midnight(dayKeys[0]!);
  const dayOf = (column: SQL | typeof conversation.createdAt | typeof usageEvent.createdAt) =>
    sql<string>`to_char(${column} at time zone ${sql.raw(`'${TIME_ZONE}'`)}, 'YYYY-MM-DD')`;
  const total = sql<number>`count(*)::int`;

  const [[totals], talks, replies, missed, [toInstall], recentConversations, recentFiles] = await Promise.all([
    db
      .select({
        projects: sql<number>`(select count(*)::int from ${project} where ${project.workspaceId} = ${workspaceId})`,
        files: sql<number>`count(*)::int`,
        filesReady: sql<number>`(count(*) filter (where ${document.status} = 'ready'))::int`,
      })
      .from(document)
      .where(eq(document.workspaceId, workspaceId)),
    db
      .select({ day: dayOf(conversation.createdAt), total })
      .from(conversation)
      .where(and(eq(conversation.workspaceId, workspaceId), gte(conversation.createdAt, since)))
      .groupBy(sql`1`),
    db
      .select({ day: dayOf(usageEvent.createdAt), total })
      .from(usageEvent)
      .where(and(eq(usageEvent.workspaceId, workspaceId), gte(usageEvent.createdAt, since)))
      .groupBy(sql`1`),
    db
      .select({ projectId: project.id, projectName: project.name, total: count() })
      .from(message)
      .innerJoin(conversation, eq(conversation.id, message.conversationId))
      .innerJoin(project, eq(project.id, conversation.projectId))
      .where(and(eq(message.workspaceId, workspaceId), eq(message.answered, false), gte(message.createdAt, midnight(dayKeys[7]!))))
      .groupBy(project.id)
      .orderBy(desc(count()), asc(project.name)),
    // Project dengan file siap terbanyak yang belum punya domain dan key publik.
    db
      .select({ id: project.id, name: project.name })
      .from(project)
      .innerJoin(document, and(eq(document.projectId, project.id), eq(document.status, "ready")))
      .where(
        and(
          eq(project.workspaceId, workspaceId),
          sql`not (cardinality(${project.allowedOrigins}) > 0 and exists (select 1 from ${apiKey} where ${apiKey.projectId} = ${project.id} and ${apiKey.kind} = 'pk' and ${apiKey.revokedAt} is null))`,
        ),
      )
      .groupBy(project.id)
      .orderBy(desc(count()), asc(project.name))
      .limit(1),
    db
      .select({
        id: conversation.id,
        projectId: conversation.projectId,
        projectName: project.name,
        channel: conversation.channel,
        lastMessageAt: conversation.lastMessageAt,
        firstQuestion: sql<string>`(select ${message.content} from ${message} where ${message.conversationId} = ${conversation.id} order by ${message.createdAt} limit 1)`,
      })
      .from(conversation)
      .innerJoin(project, eq(project.id, conversation.projectId))
      .where(eq(conversation.workspaceId, workspaceId))
      .orderBy(desc(conversation.lastMessageAt))
      .limit(RECENT),
    db
      .select({
        id: document.id,
        projectId: document.projectId,
        projectName: project.name,
        name: document.name,
        kind: document.kind,
        status: document.status,
        createdAt: document.createdAt,
      })
      .from(document)
      .innerJoin(project, eq(project.id, document.projectId))
      .where(eq(document.workspaceId, workspaceId))
      .orderBy(desc(document.createdAt))
      .limit(RECENT),
  ]);

  const find = (rows: { day: string; total: number }[], day: string) => rows.find((row) => row.day === day)?.total ?? 0;
  const all: DayCount[] = dayKeys.map((day) => ({ day, conversations: find(talks, day), replies: find(replies, day) }));
  const sum = (days: DayCount[]) => ({
    conversations: days.reduce((n, d) => n + d.conversations, 0),
    replies: days.reduce((n, d) => n + d.replies, 0),
  });
  const days = all.slice(7);

  return {
    ...totals!,
    days,
    week: sum(days),
    previousWeek: sum(all.slice(0, 7)),
    unanswered: missed.reduce((n, row) => n + row.total, 0),
    unansweredByProject: missed,
    toInstall: toInstall ?? null,
    recentConversations,
    recentFiles,
  };
}
