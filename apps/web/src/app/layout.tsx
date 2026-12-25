import type { Metadata, Viewport } from "next";
import { Inter, Schibsted_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const schibsted = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted" });

export const metadata: Metadata = {
  title: { default: "Knobase", template: "%s | Knobase" },
  description: "Ubah file bisnismu menjadi chatbot yang bisa dipasang di website.",
};

export const viewport: Viewport = { themeColor: "#edefed", viewportFit: "cover", interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" data-scroll-behavior="smooth" className={`${inter.variable} ${schibsted.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
