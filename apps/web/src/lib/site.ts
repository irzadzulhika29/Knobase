/** Alamat publik untuk canonical, sitemap, dan gambar pratinjau. Tidak memakai loadEnv, karena `next build` harus jalan tanpa .env. */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  const { BETTER_AUTH_URL: own, VERCEL_PROJECT_PRODUCTION_URL: vercel } = env;
  // Alamat yang salah tulis tidak dilempar di sini, supaya galat yang muncul berasal dari parseEnv dan menyebut nama variabelnya.
  if (own && URL.canParse(own) && !/\/\/(localhost|127\.0\.0\.1)\b/.test(own)) return new URL(own).origin;
  return vercel ? `https://${vercel}` : "http://localhost:3001";
}

/** Halaman yang ingin ditemukan lewat mesin pencari. */
export const PUBLIC_PAGES = ["/", "/chatbot-rag", "/jasa-pembuatan-chatbot"] as const;
