/** Tulisannya mengikuti warna teks di sekitarnya, supaya bisa dipakai di bidang terang dan gelap. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 34 34" className="size-9 shrink-0" aria-hidden="true">
        <rect width="34" height="34" rx="10" className="fill-accent" />
        <path d="M12 7.5h10A5.5 5.5 0 0 1 27.5 13v5a5.5 5.5 0 0 1-5.5 5.5h-6.5L10 27.5v-4.37A5.5 5.5 0 0 1 6.5 18v-5A5.5 5.5 0 0 1 12 7.5z" className="fill-forest" />
        <path d="M12 13.3h10M12 17.7h6" className="stroke-accent" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <span data-logotype className="font-display text-[21px] font-bold tracking-[-0.02em]">Knobase</span>
    </span>
  );
}
