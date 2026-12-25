const channel = (value: number) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(Number.parseInt(hex.slice(i, i + 2), 16)));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

export const DARK = "#12151c";
export const LIGHT = "#ffffff";

/** Memilih warna teks yang paling terbaca di atas warna aksen pilihan pemilik project. */
export function readableOn(hex: string): string {
  const l = luminance(hex);
  const onDark = (l + 0.05) / (luminance(DARK) + 0.05);
  const onLight = 1.05 / (l + 0.05);
  return onDark >= onLight ? DARK : LIGHT;
}
