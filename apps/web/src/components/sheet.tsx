import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "./card";
import { ArrowLeft, Search } from "./icons";

type HeaderProps = { title: string; description?: ReactNode; actions?: ReactNode; back?: { href?: string; label: string } };

/** Judul besar di kiri, aksi utama di kanan. */
export function PageHeader({ title, description, actions, back }: HeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-1">
      <div className="min-w-0">
        {back && <BackLink {...back} />}
        <h1 className="font-display text-[28px] leading-tight font-bold tracking-[-0.02em] wrap-anywhere sm:text-[34px]">{title}</h1>
        {description && <p className="mt-1 max-w-[65ch] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">{actions}</div>}
    </header>
  );
}

/** Tanpa `href`, misalnya di kerangka halaman, tampil sama tetapi belum bisa diklik. */
function BackLink({ href, label }: { href?: string; label: string }) {
  const className = "mb-1 inline-flex h-9 items-center gap-2 rounded-lg text-sm font-semibold text-accent-deep";
  const content = (
    <>
      <ArrowLeft className="size-[18px]" aria-hidden="true" />
      {label}
    </>
  );
  return href ? (
    <Link href={href} className={className}>
      {content}
    </Link>
  ) : (
    <span className={className}>{content}</span>
  );
}

/** Judul halaman dengan satu kartu putih di bawahnya. */
export function Sheet({ children, ...header }: HeaderProps & { children: ReactNode }) {
  return (
    <>
      <PageHeader {...header} />
      <Card className="overflow-clip pb-3">{children}</Card>
    </>
  );
}

export const SheetBody = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`px-5 py-5 md:px-6 ${className}`}>{children}</div>
);

export function SearchField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
      <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-xl bg-surface pr-4 pl-12 shadow-card placeholder:text-muted"
      />
    </label>
  );
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="px-5 py-12 md:px-6">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <p className="mt-1.5 max-w-[56ch] text-muted">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
