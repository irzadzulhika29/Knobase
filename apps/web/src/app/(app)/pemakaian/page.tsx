import { MODEL_CATALOG } from "@knobase/core/ai/catalog";
import { getUsage, nextReset, usageByProject } from "@knobase/core/quota";
import type { Metadata } from "next";
import { Card, CardTitle } from "@/components/card";
import { IconTile } from "@/components/icon-tile";
import { ChartNoAxesColumn } from "@/components/icons";
import { CreditMeter } from "@/components/meter";
import { EmptyState, Sheet } from "@/components/sheet";
import { formatDate, formatNumber } from "@/lib/format";
import { services } from "@/lib/server";
import { requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Pemakaian" };

export default async function UsagePage() {
  const { db, env } = services();
  const { workspaceId } = await requireWorkspace();
  const [usage, projects] = await Promise.all([
    getUsage(db, workspaceId, { limit: env.MONTHLY_CREDITS }),
    usageByProject(db, workspaceId),
  ]);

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
        <table className="data-table">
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
                    <IconTile icon={ChartNoAxesColumn} tone="mint" />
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
        <CardTitle note="Sebanding dengan biaya tiap model">Kredit per balasan</CardTitle>
        <dl className="mt-3 gap-x-12 text-[15px] md:columns-2 xl:columns-3">
          {MODEL_CATALOG.map((model) => (
            <div key={model.id} className="flex break-inside-avoid justify-between gap-6 border-b border-line py-2.5">
              <dt>{model.label}</dt>
              <dd className="shrink-0 text-muted tabular-nums">{model.credits} kredit</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  );
}
