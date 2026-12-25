import { Search } from "lucide-react";
import type { ReactNode } from "react";

/** Aksi utama di kiri, pencarian di kanan, seperti di acuan. `pinned` menahannya tetap terlihat di ponsel juga. */
export function Toolbar({ children, pinned = false }: { children: ReactNode; pinned?: boolean }) {
  return (
    <div
      className={`top-0 z-10 flex min-h-[71px] items-center justify-between gap-3 border-b border-rule bg-wash px-5 py-3 lg:sticky lg:pr-8 ${pinned ? "sticky" : "flex-wrap"}`}
    >
      {children}
    </div>
  );
}

/** Lembar putih yang menempel ke tepi kanan dan bawah panel. */
export function Sheet({ title, description, aside, children }: { title: string; description?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex grow flex-col pt-3.5 lg:pl-5">
      <section className="grow bg-surface pb-10 lg:rounded-tl-lg">
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 pb-6 md:px-[34px]">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold wrap-anywhere">{title}</h1>
            {description && <p className="mt-1 max-w-[65ch] text-sm text-muted">{description}</p>}
          </div>
          {aside}
        </header>
        {children}
      </section>
    </div>
  );
}

export const SheetBody = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`px-5 md:px-[34px] ${className}`}>{children}</div>
);

export function SearchField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="relative w-full sm:w-[284px]">
      <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-[47px] w-full rounded-lg bg-surface pr-4 pl-12 placeholder:text-muted"
      />
    </label>
  );
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mx-5 border-t border-line py-14 md:mx-[34px]">
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 max-w-[56ch] text-sm text-muted">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
