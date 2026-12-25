/** Tulisannya mengikuti warna teks di sekitarnya, supaya bisa dipakai di bidang terang dan gelap. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      {/* Folder yang bicara. Versi untuk ukuran sangat kecil ada di app/icon.svg. */}
      <svg viewBox="0 0 512 512" className="size-9 shrink-0" aria-hidden="true">
        <rect width="512" height="512" rx="136" className="fill-forest" />
        <g transform="translate(5 -5) scale(.98)">
          <rect x="160" y="58" width="222" height="160" rx="28" fill="#fff" />
          <path d="M206 104h130" className="stroke-accent-deep" strokeWidth="18" strokeLinecap="round" />
          <path
            d="M48 176a56 56 0 0 1 56-56h62c20 0 34 6 46 18l10 10c8 8 18 12 30 12h156a56 56 0 0 1 56 56v138a56 56 0 0 1-56 56H226l-80 64c-11 9-26 1-26-13v-51h-16a56 56 0 0 1-56-56z"
            className="fill-accent"
          />
          <path d="M224 304q32 36 64 0" fill="none" className="stroke-forest" strokeWidth="18" strokeLinecap="round" />
          <g className="fill-forest">
            <circle cx="176" cy="276" r="34" />
            <circle cx="336" cy="276" r="34" />
          </g>
          <circle cx="187" cy="264" r="11" fill="#fff" />
          <circle cx="347" cy="264" r="11" fill="#fff" />
        </g>
      </svg>
      <span data-logotype className="font-display text-[21px] font-bold tracking-[-0.02em]">Knobase</span>
    </span>
  );
}
