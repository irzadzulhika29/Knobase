const RADIUS = 54;
const LENGTH = 2 * Math.PI * RADIUS;

type Props = { label: string; note: string; value: number; total: number; from: string; to: string };

/** Persentase dalam cincin. `total` nol berarti belum ada yang bisa dihitung. */
export function Ring({ label, note, value, total, from, to }: Props) {
  const share = total === 0 ? 0 : value / total;
  const id = `ring-${label.toLowerCase().replaceAll(" ", "-")}`;
  return (
    <div className="flex min-w-0 flex-col items-center text-center">
      <div className="relative">
        <svg viewBox="0 0 128 128" className="size-32 -rotate-90" aria-hidden="true">
          <defs>
            <linearGradient id={id} x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor={from} />
              <stop offset="1" stopColor={to} />
            </linearGradient>
          </defs>
          <circle cx="64" cy="64" r={RADIUS} fill="none" strokeWidth="12" className="stroke-line" />
          {share > 0 && (
            <circle cx="64" cy="64" r={RADIUS} fill="none" strokeWidth="12" stroke={`url(#${id})`} strokeDasharray={`${share * LENGTH} ${LENGTH}`} />
          )}
        </svg>
        <p className="absolute inset-0 grid place-content-center">
          <span className="text-[13px] text-muted">{label}</span>
          <span className="font-display text-2xl leading-tight font-bold">{total === 0 ? "Belum ada" : `${Math.round(share * 100)}%`}</span>
        </p>
      </div>
      <p className="mt-3 text-sm text-soft">{note}</p>
    </div>
  );
}
