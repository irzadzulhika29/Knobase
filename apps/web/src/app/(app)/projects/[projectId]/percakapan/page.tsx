import { listConversations } from "@knobase/core/conversations";
import { MessageSquareText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/button";
import { EmptyState, Sheet, Toolbar } from "@/components/sheet";
import { channelName } from "@/lib/channels";
import { formatDateTime } from "@/lib/format";
import { services } from "@/lib/server";
import { requireProject } from "@/lib/session";

export const metadata: Metadata = { title: "Percakapan" };

export default async function ConversationsPage({ params, searchParams }: PageProps<"/projects/[projectId]/percakapan">) {
  const { workspaceId, project } = await requireProject((await params).projectId);
  const { tampil, hal } = await searchParams;
  const unansweredOnly = tampil === "tidak-terjawab";
  const page = Math.min(1000, Math.max(1, Number.parseInt(String(hal), 10) || 1));
  const { rows, hasMore } = await listConversations(services().db, workspaceId, project.id, { page, unansweredOnly });
  const base = `/projects/${project.id}/percakapan`;
  const link = (target: number, only = unansweredOnly) => {
    const query = new URLSearchParams();
    if (only) query.set("tampil", "tidak-terjawab");
    if (target > 1) query.set("hal", String(target));
    return query.size > 0 ? `${base}?${query}` : base;
  };

  return (
    <>
      <Toolbar>
        <nav aria-label="Saring percakapan" className="flex gap-1">
          <Filter href={link(1, false)} active={!unansweredOnly}>
            Semua
          </Filter>
          <Filter href={link(1, true)} active={unansweredOnly}>
            Tidak terjawab
          </Filter>
        </nav>
      </Toolbar>
      <Sheet
        title="Percakapan"
        description={unansweredOnly ? "Pertanyaan yang jawabannya tidak ada di file. Tambahkan informasinya supaya bot bisa menjawab." : undefined}
      >
        {rows.length === 0 ? (
          <EmptyState title={unansweredOnly ? "Tidak ada yang terlewat" : "Belum ada percakapan"}>
            {unansweredOnly
              ? "Semua pertanyaan sejauh ini terjawab dari file."
              : "Percakapan dari website, API, dan playground akan muncul di sini."}
          </EmptyState>
        ) : (
          <table className="data-table">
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
                    <Link href={`${base}/${row.id}`} className="flex items-center gap-7 after:absolute after:inset-0">
                      <MessageSquareText className="size-6 shrink-0 text-navy" strokeWidth={1.7} aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="line-clamp-1 wrap-anywhere">{row.firstQuestion}</span>
                        {row.unanswered > 0 && <span className="block text-[13px] text-warn">{row.unanswered} tidak terjawab</span>}
                      </span>
                    </Link>
                  </td>
                  <td className="whitespace-nowrap">{channelName(row.channel)}</td>
                  <td className="whitespace-nowrap">{row.messageCount} pesan</td>
                  <td className="whitespace-nowrap">{formatDateTime(row.lastMessageAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {(page > 1 || hasMore) && (
          <nav aria-label="Halaman" className="flex gap-2 border-t border-line px-5 pt-5 md:px-[34px]">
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
    </>
  );
}

const Filter = ({ href, active, children }: { href: string; active: boolean; children: string }) => (
  <Link
    href={href}
    aria-current={active ? "page" : undefined}
    className={`grid h-11 place-items-center rounded-lg px-4 font-medium transition-colors ${active ? "bg-surface text-accent-deep" : "text-muted hover:text-ink"}`}
  >
    {children}
  </Link>
);
