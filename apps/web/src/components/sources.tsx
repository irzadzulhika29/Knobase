import type { MessageSource } from "@knobase/core/db/schema/index";

export function Sources({ sources }: { sources: MessageSource[] }) {
  if (sources.length === 0) return null;
  return (
    <ul aria-label="Sumber jawaban" className="mt-2.5 space-y-0.5 border-t border-line pt-2 text-[13px] text-muted">
      {sources.map((source) => (
        <li key={source.n} className="flex gap-2">
          <span className="font-medium text-accent-deep tabular-nums">{source.n}</span>
          <span className="min-w-0 wrap-anywhere">
            {source.documentName}
            {source.heading && `, ${source.heading}`}
            {source.page && `, hal. ${source.page}`}
          </span>
        </li>
      ))}
    </ul>
  );
}
