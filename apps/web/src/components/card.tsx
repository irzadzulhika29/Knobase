import type { ReactNode } from "react";

export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <section className={`relative min-w-0 rounded-card bg-surface shadow-card ${className}`}>{children}</section>
);

export const CardTitle = ({ children, note }: { children: ReactNode; note?: ReactNode }) => (
  <header>
    <h2 className="font-display text-xl font-bold tracking-[-0.01em]">{children}</h2>
    {note && <p className="mt-0.5 text-sm text-muted">{note}</p>}
  </header>
);

/** Lengkung hijau muda di sudut kanan bawah kartu. */
export const Swoosh = () => (
  <svg viewBox="0 0 306 200" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 -z-10 size-full rounded-card">
    <defs>
      <linearGradient id="swoosh" x1="0" x2="1">
        <stop offset="0" stopColor="#c9f7cf" />
        <stop offset="1" stopColor="#d9faf1" />
      </linearGradient>
    </defs>
    <path d="M0 184C120 218 232 168 306 66V200H0Z" fill="url(#swoosh)" />
  </svg>
);
