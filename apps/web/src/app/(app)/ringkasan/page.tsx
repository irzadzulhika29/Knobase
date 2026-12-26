import { getOverview } from "@knobase/core/overview";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ActivityChart } from "@/components/activity-chart";
import { ButtonLink } from "@/components/button";
import { Card, CardTitle, Swoosh } from "@/components/card";
import { IconTile } from "@/components/icon-tile";
import { ChevronRight, CircleCheck, CircleHelp, type IconType, MessageSquareText, Reply } from "@/components/icons";
import { Ring } from "@/components/ring";
import { EmptyState, PageHeader } from "@/components/sheet";
import { channelName } from "@/lib/channels";
import { FILE_KIND, FILE_STATUS } from "@/lib/file-look";
import { formatAgo, formatNumber } from "@/lib/format";
import { services } from "@/lib/server";
import { requireWorkspace } from "@/lib/session";
import { NewProjectButton } from "../projects/name-form";

export const metadata: Metadata = { title: "Ringkasan" };

const MAX_UNANSWERED_PROJECTS = 3;

export default async function OverviewPage() {
  const { db } = services();
  const { workspaceId } = await requireWorkspace();
  const data = await getOverview(db, workspaceId);
  const { week, previousWeek, toInstall } = data;

  return (
    <>
      <PageHeader title="Ringkasan" description="Apa yang ditanyakan pelangganmu, dan seberapa siap bot menjawabnya." actions={<NewProjectButton />} />

      {data.projects === 0 ? (
        <Card>
          <EmptyState title="Mulai dari satu project" action={<NewProjectButton size="md" />}>
            Satu project adalah satu chatbot. Buat project, unggah FAQ atau katalogmu, lalu angka dan percakapannya muncul di sini.
          </EmptyState>
        </Card>
      ) : (
        <div className="@container flex flex-col gap-6">
          <div className="grid gap-3 sm:gap-4 @2xl:grid-cols-2 @2xl:gap-6">
            <div className="grid grid-cols-2 grid-rows-[1fr_auto] gap-3 sm:gap-4">
              <Unanswered total={data.unanswered} projects={data.unansweredByProject} />
              <Stat icon={MessageSquareText} label="Percakapan" value={week.conversations}>
                <Change now={week.conversations} before={previousWeek.conversations} />
              </Stat>
              <Stat icon={Reply} label="Balasan bot" value={week.replies}>
                <Change now={week.replies} before={previousWeek.replies} />
              </Stat>
            </div>
            <Card className="p-6">
              <CardTitle note="Tujuh hari terakhir, dari semua channel">Aktivitas</CardTitle>
              <ActivityChart days={data.days} />
            </Card>
          </div>

          <div className="grid gap-6 @2xl:grid-cols-2">
            <Card className="p-6">
              <CardTitle note="Pertanyaan pembuka pelanggan">Percakapan terbaru</CardTitle>
              <Recent empty="Belum ada percakapan. Coba tanya sesuatu di Playground.">
                {data.recentConversations.map((item) => (
                  <RecentItem
                    key={item.id}
                    href={`/projects/${item.projectId}/percakapan/${item.id}`}
                    tile={<IconTile icon={MessageSquareText} tone={item.channel === "web" ? "green" : item.channel === "api" ? "sky" : "mint"} />}
                    title={item.firstQuestion}
                    detail={`${item.projectName}, ${channelName(item.channel)}`}
                    time={formatAgo(item.lastMessageAt)}
                  />
                ))}
              </Recent>
            </Card>
            <Card className="p-6">
              <CardTitle note="Bahan jawaban yang baru masuk">File terbaru</CardTitle>
              <Recent empty="Belum ada file. Bot baru bisa menjawab setelah ada isinya.">
                {data.recentFiles.map((item) => (
                  <RecentItem
                    key={item.id}
                    href={`/projects/${item.projectId}/file`}
                    tile={<IconTile icon={FILE_KIND[item.kind][0]} tone={FILE_KIND[item.kind][1]} />}
                    title={item.name}
                    detail={`${item.projectName}, ${FILE_STATUS[item.status][0].toLowerCase()}`}
                    time={formatAgo(item.createdAt)}
                  />
                ))}
              </Recent>
            </Card>
          </div>

          <div className={`grid gap-6 ${toInstall ? "@2xl:grid-cols-2" : ""}`}>
            {toInstall && (
              <section className="on-dark relative isolate flex flex-col items-start overflow-clip rounded-card bg-forest p-6 text-white shadow-card">
                <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(22rem_16rem_at_100%_100%,rgb(86_225_108/0.5),transparent_70%)]" />
                <h2 className="font-display text-xl font-bold wrap-anywhere">Pasang {toInstall.name} di website</h2>
                <p className="mt-1 max-w-[36ch] text-white/80">Satu baris kode, dan pelanggan bisa bertanya langsung dari halamanmu.</p>
                <div className="mt-auto pt-8">
                  <ButtonLink href={`/projects/${toInstall.id}/pemasangan`}>Ambil kodenya</ButtonLink>
                </div>
              </section>
            )}
            <Card className="p-6">
              <CardTitle note="Bagian yang sudah beres">Kesiapan bot</CardTitle>
              <div className="mt-5 grid grid-cols-2 gap-4">
                <Ring
                  label="Terjawab"
                  note="balasan pekan ini"
                  value={Math.max(0, week.replies - data.unanswered)}
                  total={week.replies}
                  from="#56e16c"
                  to="#0fb39a"
                />
                <Ring label="File siap" note={`${data.filesReady} dari ${data.files} file`} value={data.filesReady} total={data.files} from="#3388ff" to="#56e16c" />
              </div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

type UnansweredProps = { total: number; projects: { projectId: string; projectName: string; total: number }[] };

/** Bagian utama halaman ini: satu-satunya angka yang langsung bisa ditindaklanjuti. */
function Unanswered({ total, projects }: UnansweredProps) {
  const rest = projects.length - MAX_UNANSWERED_PROJECTS;
  return (
    <Card className="col-span-2 flex flex-col p-5 sm:p-6">
      <h2 className="flex items-center gap-2.5 font-display text-xl font-bold tracking-[-0.01em]">
        <IconTile icon={total === 0 ? CircleCheck : CircleHelp} tone={total === 0 ? "green" : "amber"} />
        Tidak terjawab
      </h2>
      <p className="mt-4 flex items-baseline gap-2.5">
        <span className="font-display text-[48px] leading-none font-bold tabular-nums">{formatNumber(total)}</span>
        <span className="text-soft">{total === 0 ? "Semua terjawab pekan ini" : "pertanyaan pekan ini"}</span>
      </p>
      {total > 0 && (
        <ul className="-mx-2.5 mt-auto pt-3">
          {projects.slice(0, MAX_UNANSWERED_PROJECTS).map((item) => (
            <li key={item.projectId}>
              <Link
                href={`/projects/${item.projectId}/percakapan?tampil=tidak-terjawab`}
                aria-label={`Lihat ${item.total} pertanyaan tidak terjawab di ${item.projectName}`}
                className="flex min-h-11 items-center gap-3 rounded-xl px-2.5 transition-colors hover:bg-wash"
              >
                <span className="min-w-0 grow truncate font-semibold">{item.projectName}</span>
                <span className="text-soft tabular-nums">{formatNumber(item.total)}</span>
                <ChevronRight className="size-[18px] shrink-0 text-muted" aria-hidden="true" />
              </Link>
            </li>
          ))}
          {rest > 0 && <li className="px-2.5 pt-1 text-[13px] text-muted">dan {rest} project lain</li>}
        </ul>
      )}
    </Card>
  );
}

const Stat = ({ icon, label, value, children }: { icon: IconType; label: string; value: number; children: ReactNode }) => (
  <Card className="isolate flex flex-col p-4 sm:p-5">
    <Swoosh />
    <h2 className="flex flex-col gap-2.5 font-medium text-soft @5xl:flex-row @5xl:items-center">
      <IconTile icon={icon} />
      {label}
    </h2>
    <p className="mt-auto pt-3 font-display text-[32px] leading-none font-bold tabular-nums">{formatNumber(value)}</p>
    <p className="mt-1.5 text-[13px] text-soft">{children}</p>
  </Card>
);

function Change({ now, before }: { now: number; before: number }) {
  if (now === before) return "Sama dengan pekan lalu";
  const up = now > before;
  return (
    <>
      <span className={`font-semibold ${up ? "text-ok" : "text-ink"}`}>
        {up ? "+" : "−"}
        {formatNumber(Math.abs(now - before))}
      </span>{" "}
      dari pekan lalu
    </>
  );
}

const Recent = ({ empty, children }: { empty: string; children: ReactNode[] }) =>
  children.length === 0 ? <p className="mt-5 text-sm text-muted">{empty}</p> : <ul className="mt-4 space-y-1">{children}</ul>;

type RecentProps = { href: string; tile: ReactNode; title: string; detail: string; time: string };

const RecentItem = ({ href, tile, title, detail, time }: RecentProps) => (
  <li>
    <Link href={href} className="-mx-2.5 flex gap-3 rounded-xl p-2.5 transition-colors hover:bg-wash">
      {tile}
      <span className="min-w-0">
        <span className="line-clamp-1 font-semibold wrap-anywhere">{title}</span>
        <span className="line-clamp-1 text-sm text-soft">{detail}</span>
        <span className="block text-[13px] text-muted">{time}</span>
      </span>
    </Link>
  </li>
);
