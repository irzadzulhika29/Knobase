import { MODEL_CATALOG } from "@knobase/core/ai/catalog";
import { getUsage, nextReset, usageByProject } from "@knobase/core/quota";
import { ChartNoAxesColumn } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState, Sheet, SheetBody } from "@/components/sheet";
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
    <Sheet
      title="Pemakaian bulan ini"
      description={`${formatNumber(usage.used)} dari ${formatNumber(usage.limit)} kredit terpakai. Kuota direset ${formatDate(nextReset())}.`}
    >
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
                  <span className="flex items-center gap-7">
                    <ChartNoAxesColumn className="size-6 shrink-0 text-teal" strokeWidth={1.7} aria-hidden="true" />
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
      <SheetBody className="mt-8 border-t border-line pt-6">
        <h2 className="font-semibold">Kredit per balasan</h2>
        <dl className="mt-3 max-w-md divide-y divide-line text-[15px]">
          {MODEL_CATALOG.map((model) => (
            <div key={model.id} className="flex justify-between gap-6 py-2.5">
              <dt>{model.label}</dt>
              <dd className="text-muted tabular-nums">{model.credits} kredit</dd>
            </div>
          ))}
        </dl>
      </SheetBody>
    </Sheet>
  );
}
