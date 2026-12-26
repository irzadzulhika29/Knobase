/** Selalu berdampingan dengan nama bot, jadi gambarnya tidak perlu dibacakan. Alamatnya sama dengan yang dipakai widget. */
export const Avatar = ({ src, className = "" }: { src: string; className?: string }) => (
  <img src={src} alt="" width={256} height={256} className={`shrink-0 rounded-full bg-wash ${className}`} />
);
