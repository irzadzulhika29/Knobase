import { listProjects } from "@knobase/core/projects";
import { getUsage, nextReset, usageByProject } from "@knobase/core/quota";
import type { Metadata } from "next";
import { Card, CardTitle } from "@/components/card";
import { IconTile } from "@/components/icon-tile";
import { Bot } from "@/components/icons";
import { CreditMeter } from "@/components/meter";
import { EmptyState, Sheet } from "@/components/sheet";
import { formatDate, formatNumber } from "@/lib/format";
import { modelOptions } from "@/lib/models";
import { services } from "@/lib/server";
import { requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Pemakaian" };

export default async function UsagePage() {
  const { db, env } = services();
  const { workspaceId } = await requireWorkspace();
  const [usage, projects, all] = await Promise.all([
    getUsage(db, workspaceId, { limit: env.MONTHLY_CREDITS }),
    usageByProject(db, workspaceId),
    listProjects(db, workspaceId),
  ]);
  const inUse = new Set(all.map((project) => project.chatModel));
  const models = modelOptions();
  const used = models.filter((model) => inUse.has(model.id));
  const others = models.filter((model) => model.available && !inUse.has(model.id));

  return (
    <>
      <Sheet title="Pemakaian" description={`Kuota kembali penuh ${formatDate(nextReset())}.`}>
        <div className="border-b border-line px-5 py-6 md:px-6">
          <p className="mb-3">
            <span className="font-display text-[40px] leading-none font-bold tabular-nums">{formatNumber(usage.used)}</span>{" "}
            <span className="text-muted">dari {formatNumber(usage.limit)} kredit terpakai bulan ini</span>
          </p>
          <CreditMeter {...usage} />
        </div>
      {projects.length === 0 ? (
        <EmptyState title="Belum ada balasan bulan ini">Setiap balasan bot memakai kredit sesuai model yang dipilih.</EmptyState>
      ) : (
        <table className="data-table tiled">
          <thead>
            <tr>
              <th>Project</th>
              <th>Balasan</th>
              <th>Kredit</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.projectId}>
                <td>
                  <span className="flex items-center gap-3.5">
                    <IconTile icon={Bot} />
                    <span className="min-w-0 wrap-anywhere">{project.name}</span>
                  </span>
                </td>
                <td className="tabular-nums">
                  {formatNumber(project.replies)}
                  <span className="md:hidden"> balasan</span>
                </td>
                <td className="text-ink tabular-nums">
                  {formatNumber(project.credits)}
                  <span className="md:hidden"> kredit</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      </Sheet>
      <Card className="p-6">
        <CardTitle note={used.length > 0 && "Model yang dipakai project-mu"}>Kredit per balasan</CardTitle>
        {used.length > 0 && <ModelCredits models={used} />}
        {others.length > 0 && (
          <details className="mt-3">
            <summary className="w-fit cursor-pointer rounded-lg py-1 text-sm font-semibold text-accent-deep">Lihat model lain</summary>
            <ModelCredits models={others} />
          </details>
        )}
      </Card>
    </>
  );
}

const ModelCredits = ({ models }: { models: ReturnType<typeof modelOptions> }) => (
  <dl className="mt-3 gap-x-12 text-[15px] md:columns-2 xl:columns-3">
    {models.map((model) => (
      <div key={model.id} className="flex break-inside-avoid justify-between gap-6 border-b border-line py-2.5">
        <dt>{model.label}</dt>
        <dd className="shrink-0 text-muted tabular-nums">{model.credits} kredit</dd>
      </div>
    ))}
  </dl>
);
