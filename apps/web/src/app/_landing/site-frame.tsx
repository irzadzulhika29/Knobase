import Link from "next/link";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { MenuIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Menu, MenuLink } from "@/components/menu";

const NAV = [
  ["/#cara-kerja", "Cara kerja"],
  ["/#fitur", "Fitur"],
  ["/#developer", "Developer"],
  ["/#pertanyaan", "Pertanyaan"],
] as const;

const FOOTER = [
  ...NAV,
  ["/chatbot-rag", "Chatbot RAG"],
  ["/jasa-pembuatan-chatbot", "Jasa chatbot"],
  ["/masuk", "Masuk"],
  ["/daftar", "Daftar"],
] as const;

/** Menu atas dan bawah untuk semua halaman publik. */
export const SiteFrame = ({ children }: { children: ReactNode }) => (
  <div className="overflow-x-clip bg-accent-soft">
    <a href="#utama" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2">
      Lewati menu
    </a>
    <header data-sticky className="sticky top-4 z-40 -mb-20 px-4 sm:top-5">
      <div className="mx-auto flex h-16 max-w-[1080px] items-center gap-2 rounded-[20px] bg-white pr-2 pl-4 shadow-card">
        <Link href="/" aria-label="Knobase, halaman depan" className="mr-auto rounded-xl">
          <Logo />
        </Link>
        <nav aria-label="Bagian halaman" className="mr-auto hidden lg:block">
          <ul className="flex gap-1">
            {NAV.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="grid h-11 place-items-center rounded-xl px-4 font-medium transition-colors hover:bg-wash">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link href="/masuk" className="hidden h-11 place-items-center rounded-xl px-4 font-semibold transition-colors hover:bg-wash sm:grid">
          Masuk
        </Link>
        <ButtonLink href="/daftar">Coba gratis</ButtonLink>
        <Menu
          label="Buka menu"
          className="grid size-11 place-items-center rounded-xl transition-colors hover:bg-wash lg:hidden"
          trigger={<MenuIcon className="size-5" aria-hidden="true" />}
        >
          {NAV.map(([href, label]) => (
            <MenuLink key={href} href={href}>
              {label}
            </MenuLink>
          ))}
          <MenuLink href="/masuk">Masuk</MenuLink>
        </Menu>
      </div>
    </header>

    <main id="utama">{children}</main>

    <footer className="px-4">
      <div className="mx-auto flex max-w-[1160px] flex-wrap items-start justify-between gap-x-16 gap-y-10 border-t border-rule py-12 sm:py-16">
        <div>
          <Logo />
          <p className="mt-4 max-w-[34ch] text-soft">Chatbot AI layanan pelanggan yang menjawab dari file bisnismu.</p>
        </div>
        <nav aria-label="Tautan bawah">
          <ul className="grid grid-cols-2 gap-x-12 gap-y-1 font-medium sm:grid-cols-4">
            {FOOTER.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="inline-flex h-10 items-center rounded-lg underline-offset-4 hover:underline">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  </div>
);
