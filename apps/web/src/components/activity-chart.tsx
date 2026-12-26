import type { DayCount } from "@knobase/core/overview";
import { formatNumber, formatWeekday } from "@/lib/format";

const STEPS = 4;

/** Batas atas sumbu yang habis dibagi empat garis: 4, 8, 20, 40, 80, 200, ... */
function axisTop(max: number): number {
  for (let unit = 1; ; unit *= 10) {
    for (const step of [1, 2, 5]) if (step * unit * STEPS >= max) return step * unit * STEPS;
  }
}

const Key = ({ className, children }: { className: string; children: string }) => (
  <li className="flex items-center gap-2">
    <span className={className} aria-hidden="true" />
    {children}
  </li>
);

export function ActivityChart({ days }: { days: DayCount[] }) {
  const top = axisTop(Math.max(...days.map((d) => Math.max(d.conversations, d.replies))));
  const up = (value: number) => 100 - (value / top) * 100;
  const points = days.map((d, i): [number, number] => [((i + 0.5) / days.length) * 100, up(d.replies)]);
  const line = points.map(([x, y]) => `${x},${y}`).join(" ");

  return (
    <figure className="mt-4">
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-soft">
        <Key className="size-3 rounded-[4px] bg-sky">Percakapan</Key>
        <Key className="h-0.5 w-4 rounded-full bg-chart-line">Balasan bot</Key>
      </ul>
      <div aria-hidden="true" className="flex h-60 gap-3 pb-7">
        <ol className="flex w-8 shrink-0 flex-col justify-between text-right text-[13px] leading-none text-muted tabular-nums">
          {Array.from({ length: STEPS + 1 }, (_, i) => (
            <li key={i} className="-my-1.5">
              {formatNumber(top - (top / STEPS) * i)}
            </li>
          ))}
        </ol>
        <div className="relative grow">
          <div className="absolute inset-0 flex flex-col justify-between">
            {Array.from({ length: STEPS + 1 }, (_, i) => (
              <span key={i} className={`border-t ${i === STEPS ? "border-field" : "border-line"}`} />
            ))}
          </div>
          <ol className="absolute inset-0 grid grid-cols-7">
            {days.map((d) => (
              <li key={d.day} className="group relative">
                <span
                  className="absolute bottom-0 left-1/2 w-[46%] max-w-9 -translate-x-1/2 rounded-t-[5px] bg-sky/80 transition-colors group-hover:bg-sky"
                  style={{ height: `${100 - up(d.conversations)}%` }}
                />
                <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 text-[13px] text-muted">{formatWeekday(d.day)}</span>
              </li>
            ))}
          </ol>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full overflow-visible">
            <polyline points={line} fill="none" className="stroke-chart-line" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <ol className="absolute inset-0 grid grid-cols-7">
            {days.map((d, i) => (
              <li key={d.day} className="group relative">
                <span
                  className="absolute left-1/2 size-2.5 -translate-1/2 rounded-full bg-chart-line ring-2 ring-surface"
                  style={{ top: `${points[i]![1]}%` }}
                />
                <span
                  className={`pointer-events-none absolute top-2 z-10 hidden w-max rounded-xl bg-forest px-3 py-2 text-[13px] text-white shadow-float group-hover:block ${i > 3 ? "right-1/2" : "left-1/2"}`}
                >
                  <span className="block font-semibold">{formatWeekday(d.day)}</span>
                  <span className="block tabular-nums">{formatNumber(d.conversations)} percakapan</span>
                  <span className="block tabular-nums">{formatNumber(d.replies)} balasan</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <table className="sr-only">
        <caption>Percakapan dan balasan bot per hari</caption>
        <thead>
          <tr>
            <th scope="col">Hari</th>
            <th scope="col">Percakapan</th>
            <th scope="col">Balasan</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <th scope="row">{formatWeekday(d.day)}</th>
              <td>{d.conversations}</td>
              <td>{d.replies}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
