import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });

export const metadata: Metadata = {
  title: { default: "Knobase", template: "%s | Knobase" },
  description: "Ubah file bisnismu menjadi chatbot yang bisa dipasang di website.",
};

export const viewport: Viewport = { themeColor: "#dde1e8", viewportFit: "cover", interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={dmSans.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
