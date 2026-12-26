import Link from "next/link";
import { formatNumber } from "@/lib/format";
import { CreditMeter } from "./meter";
import { AccountNav, SidebarNav } from "./sidebar-nav";

type Props = { projects: { id: string; name: string }[]; usage: { used: number; limit: number } };

export function Sidebar({ projects, usage }: Props) {
  return (
    <div className="flex grow flex-col px-4 pb-4">
      <SidebarNav projects={projects} />
      <div className="mt-auto pt-6">
        <Link href="/pemakaian" className="block rounded-xl px-3.5 py-2.5 transition-colors hover:bg-wash max-lg:mb-3">
          <span className="mb-2 flex items-baseline justify-between gap-2 text-[13px]">
            <span className="text-muted">Kredit bulan ini</span>
            <span className="font-semibold tabular-nums">
              {formatNumber(usage.used)} / {formatNumber(usage.limit)}
            </span>
          </span>
          <CreditMeter {...usage} />
        </Link>
        {/* Di layar lebar, menu akun di kanan atas sudah memuat isinya. */}
        <div className="border-t border-line pt-3 lg:hidden">
          <AccountNav />
        </div>
      </div>
    </div>
  );
}
