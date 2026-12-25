import type { MetadataRoute } from "next";

/** Hanya untuk ikon saat halaman disimpan ke layar utama. Halamannya tetap terbuka di browser biasa. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Knobase",
    short_name: "Knobase",
    display: "browser",
    background_color: "#edefed",
    theme_color: "#edefed",
    icons: [
      { src: "/ikon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/ikon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/ikon-penuh-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
