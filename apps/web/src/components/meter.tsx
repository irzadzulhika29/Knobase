import { formatNumber } from "@/lib/format";

export function CreditMeter({ used, limit }: { used: number; limit: number }) {
  const percent = Math.min(100, (used / limit) * 100);
  return (
    <div
      role="progressbar"
      aria-label="Kredit bulan ini"
      aria-valuenow={used}
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuetext={`${formatNumber(used)} dari ${formatNumber(limit)}`}
      className="h-2 overflow-hidden rounded-full bg-line"
    >
      <div className={`h-full rounded-full ${percent >= 90 ? "bg-danger" : "bg-accent"}`} style={{ width: `${percent}%` }} />
    </div>
  );
}
