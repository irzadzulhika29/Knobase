import { listConversations } from "@knobase/core/conversations";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/button";
import { IconTile } from "@/components/icon-tile";
import { MessageSquareText } from "@/components/icons";
import { SegmentLinks } from "@/components/segments";
import { EmptyState, Sheet } from "@/components/sheet";
import { channelName } from "@/lib/channels";
import { formatDateTime } from "@/lib/format";
import { services } from "@/lib/server";
import { requireProject, requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Percakapan" };

export default async function ConversationsPage({ params, searchParams }: PageProps<"/projects/[projectId]/percakapan">) {
  const { projectId } = await params;
  const { workspaceId } = await requireWorkspace();
  const { tampil, hal } = await searchParams;
  const unansweredOnly = tampil === "tidak-terjawab";
  const page = Math.min(1000, Math.max(1, Number.parseInt(String(hal), 10) || 1));
  const [{ project }, { rows, hasMore }] = await Promise.all([
    requireProject(projectId),
    listConversations(services().db, workspaceId, projectId, { page, unansweredOnly }),
  ]);
  const base = `/projects/${project.id}/percakapan`;
  const link = (target: number, only = unansweredOnly) => {
    const query = new URLSearchParams();
    if (only) query.set("tampil", "tidak-terjawab");
    if (target > 1) query.set("hal", String(target));
    return query.size > 0 ? `${base}?${query}` : base;
  };

  return (
      <Sheet
        title="Percakapan"
        actions={
          <SegmentLinks
            label="Saring percakapan"
            items={[
              { href: link(1, false), name: "Semua", active: !unansweredOnly },
              { href: link(1, true), name: "Tidak terjawab", active: unansweredOnly },
            ]}
          />
        }
      >
        {rows.length === 0 ? (
          <EmptyState title={unansweredOnly ? "Tidak ada yang terlewat" : "Belum ada percakapan"}>
            {unansweredOnly
              ? "Semua pertanyaan sejauh ini terjawab dari file."
              : "Percakapan dari website, API, dan playground akan muncul di sini."}
          </EmptyState>
        ) : (
          <table className="data-table tiled">
            <thead>
              <tr>
                <th>Pertanyaan pertama</th>
                <th>Channel</th>
                <th>Pesan</th>
                <th>Terakhir</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link href={`${base}/${row.id}`} className="flex items-center gap-3.5 after:absolute after:inset-0">
                      <IconTile icon={MessageSquareText} tone="plain" />
                      <span className="min-w-0">
                        <span className="line-clamp-1 wrap-anywhere">{row.firstQuestion}</span>
                        {row.unanswered > 0 && <span className="block text-[13px] text-warn">{row.unanswered} tidak terjawab</span>}
                      </span>
                    </Link>
                  </td>
                  <td className="whitespace-nowrap">{channelName(row.channel)}</td>
                  <td className="whitespace-nowrap max-md:hidden">{row.messageCount} pesan</td>
                  <td className="whitespace-nowrap">{formatDateTime(row.lastMessageAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {(page > 1 || hasMore) && (
          <nav aria-label="Halaman" className="flex gap-2 border-t border-line px-5 pt-4 pb-2 md:px-6">
            {page > 1 && (
              <ButtonLink href={link(page - 1)} variant="secondary" size="sm">
                Lebih baru
              </ButtonLink>
            )}
            {hasMore && (
              <ButtonLink href={link(page + 1)} variant="secondary" size="sm">
                Lebih lama
              </ButtonLink>
            )}
          </nav>
        )}
      </Sheet>
  );
}
