import Link from "next/link";
import { PendingLabel } from "./pending-label";

/** Bentuk pemilih bersama. Tab di dalam kartu, misalnya bahasa contoh kode, memakai garis bawah di `tabs.tsx`. */
export const segmentsClass = "gap-1 rounded-xl bg-surface p-1 shadow-card";
export const segmentClass = (active: boolean) =>
  `grid h-10 place-items-center rounded-lg px-4 text-sm font-semibold whitespace-nowrap transition-colors ${active ? "bg-forest text-white" : "text-soft hover:text-ink"}`;

type Item = { href: string; name: string; active: boolean };

/** Pilihan yang tersimpan di alamat halaman. */
export const SegmentLinks = ({ label, items, className = "flex" }: { label: string; items: Item[]; className?: string }) => (
  <nav aria-label={label} className={`${segmentsClass} ${className}`}>
    {items.map(({ href, name, active }) => (
      <Link key={name} href={href} scroll={false} aria-current={active ? "page" : undefined} className={segmentClass(active)}>
        <PendingLabel>{name}</PendingLabel>
      </Link>
    ))}
  </nav>
);
