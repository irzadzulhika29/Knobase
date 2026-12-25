import { nextReset } from "@knobase/core/quota";
import { formatDate, formatNumber } from "@/lib/format";
import { ButtonLink } from "./button";
import { SidebarNav } from "./sidebar-nav";

type Props = { projects: { id: string; name: string }[]; usage: { used: number; limit: number } };

export function Sidebar({ projects, usage }: Props) {
  const percent = Math.min(100, (usage.used / usage.limit) * 100);
  return (
    <div className="flex min-h-full flex-col pb-8">
      <SidebarNav projects={projects} />
      <div className="mt-9 px-9">
        <p id="credit-label" className="text-[13px] text-muted">
          Kredit bulan ini
        </p>
        <p className="mt-0.5 text-[15px] tabular-nums">
          {formatNumber(usage.used)} / {formatNumber(usage.limit)}
        </p>
        <div
          role="progressbar"
          aria-labelledby="credit-label"
          aria-valuenow={usage.used}
          aria-valuemin={0}
          aria-valuemax={usage.limit}
          className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-canvas"
        >
          <div className={`h-full rounded-full ${percent >= 90 ? "bg-danger" : "bg-accent"}`} style={{ width: `${percent}%` }} />
        </div>
      </div>
      <div className="mx-9 mt-8 rounded-lg bg-surface p-3 shadow-[0_1px_12px_rgb(18_21_28/0.05)]">
        <p className="text-sm">Paketmu</p>
        <p className="text-[26px] leading-tight">Gratis</p>
        <p className="mt-1 text-xs text-soft">Direset {formatDate(nextReset())}</p>
        <ButtonLink href="/pemakaian" size="sm" className="mt-4">
          Lihat pemakaian
        </ButtonLink>
      </div>
    </div>
  );
}
