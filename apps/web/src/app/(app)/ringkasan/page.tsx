import { getOverview } from "@knobase/core/overview";
import { getUsage, nextReset } from "@knobase/core/quota";
import { Bot, CircleHelp, type LucideIcon, MessageSquareText, Reply } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ActivityChart } from "@/components/activity-chart";
import { ButtonLink } from "@/components/button";
import { Card, CardTitle, Swoosh } from "@/components/card";
import { IconTile } from "@/components/icon-tile";
import { Ring } from "@/components/ring";
import { EmptyState, PageHeader } from "@/components/sheet";
import { channelName } from "@/lib/channels";
import { FILE_KIND, FILE_STATUS } from "@/lib/file-look";
import { formatAgo, formatDate, formatNumber } from "@/lib/format";
import { services } from "@/lib/server";
import { requireWorkspace } from "@/lib/session";
import { NewProjectButton } from "../projects/name-form";

export const metadata: Metadata = { title: "Ringkasan" };

export default async function OverviewPage() {
  const { db, env } = services();
  const { workspaceId } = await requireWorkspace();
  const [data, usage] = await Promise.all([getOverview(db, workspaceId), getUsage(db, workspaceId, { limit: env.MONTHLY_CREDITS })]);
  const { week, previousWeek } = data;
  const newest = data.recentFiles[0]?.projectId;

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
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-6 2xl:grid-cols-4">
            <Stat icon={Bot} label="Project" value={data.projects}>
              {formatNumber(data.filesReady)} file siap dipakai
            </Stat>
            <Stat icon={MessageSquareText} label="Percakapan" value={week.conversations}>
              <Change now={week.conversations} before={previousWeek.conversations} />
            </Stat>
            <Stat icon={Reply} label="Balasan bot" value={week.replies}>
              <Change now={week.replies} before={previousWeek.replies} />
            </Stat>
            <Stat icon={CircleHelp} label="Tidak terjawab" value={data.unanswered}>
              {data.unanswered === 0 ? "Semua terjawab pekan ini" : "Pekan ini, perlu ditambah di file"}
            </Stat>
          </div>

          <div className="grid gap-6 lg:grid-cols-2 2xl:grid-cols-4">
            <Card className="p-6 lg:col-span-2">
              <CardTitle note="Tujuh hari terakhir, dari semua channel">Aktivitas</CardTitle>
              <ActivityChart days={data.days} />
            </Card>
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

          <div className="grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
            <section className="on-dark relative isolate flex flex-col items-start overflow-clip rounded-card bg-forest p-6 text-white shadow-card">
              <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(22rem_16rem_at_100%_100%,rgb(86_225_108/0.5),transparent_70%)]" />
              <h2 className="font-display text-xl font-bold">Pasang di website</h2>
              <p className="mt-1 max-w-[36ch] text-white/80">Satu baris kode, dan pelanggan bisa bertanya langsung dari halamanmu.</p>
              <div className="mt-auto pt-8">
                <ButtonLink href={newest ? `/projects/${newest}/pemasangan` : "/projects"}>Ambil kodenya</ButtonLink>
              </div>
            </section>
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
            <Card className="isolate flex flex-col p-6 lg:col-span-2 2xl:col-span-1">
              <Swoosh />
              <CardTitle note={`Kuota kembali penuh ${formatDate(nextReset())}`}>Sisa kredit</CardTitle>
              <p className="mt-6 text-center font-display text-[56px] leading-none font-bold tracking-[-0.03em] tabular-nums">
                {formatNumber(Math.max(0, usage.limit - usage.used))}
              </p>
              <p className="mt-2 text-center text-sm text-soft">dari {formatNumber(usage.limit)} kredit bulan ini</p>
              <div className="mt-auto pt-6 text-center">
                <ButtonLink href="/pemakaian" variant="secondary" size="sm">
                  Lihat pemakaian
                </ButtonLink>
              </div>
            </Card>
          </div>
        </>
      )}
    </>
  );
}

const Stat = ({ icon, label, value, children }: { icon: LucideIcon; label: string; value: number; children: ReactNode }) => (
  <Card className="isolate p-4 sm:p-6">
    <Swoosh />
    <h2 className="flex flex-col gap-2.5 font-medium text-soft sm:flex-row sm:items-center sm:gap-3 sm:text-[17px]">
      <IconTile icon={icon} />
      {label}
    </h2>
    <p className="mt-3 font-display text-[40px] leading-none font-bold tabular-nums">{formatNumber(value)}</p>
    <p className="mt-2 text-sm text-soft sm:mt-3 sm:text-[15px]">{children}</p>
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
