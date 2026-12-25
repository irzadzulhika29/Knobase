"use client";
import { ChevronDown, CircleHelp, LogOut, Menu as MenuIcon, Settings, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";
import { authClient } from "@/lib/auth-client";
import { IconButton } from "./button";
import { Logo } from "./logo";
import { Menu, MenuButton, MenuLink } from "./menu";

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0]?.toUpperCase())
    .join("");

const linkClass = "hidden h-10 items-center gap-2 rounded-lg px-2.5 text-[15px] transition-colors hover:text-accent-deep md:flex";

export function TopBar({ name, email, sidebar }: { name: string; email: string; sidebar: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);

  // Berpindah halaman menutup laci.
  useEffect(() => drawer.current?.close(), [pathname]);

  async function signOut() {
    await authClient.signOut();
    router.replace("/masuk");
    router.refresh();
  }

  return (
    <header className="flex h-[65px] shrink-0 items-center gap-1 px-3 sm:px-5 lg:pr-7 lg:pl-9">
      <IconButton icon={MenuIcon} label="Buka menu" onClick={() => drawer.current?.showModal()} className="lg:hidden" />
      <Link href="/projects" className="mr-auto rounded-lg">
        <Logo />
      </Link>

      <Link href="/pengaturan" className={linkClass}>
        Pengaturan <Settings className="size-[18px]" aria-hidden="true" />
      </Link>
      <Link href="/bantuan" className={linkClass}>
        Bantuan <CircleHelp className="size-[18px]" aria-hidden="true" />
      </Link>
      <Menu
        label={`Akun ${name}`}
        className="flex items-center gap-3 rounded-lg py-1 pl-1 md:ml-8"
        trigger={
          <>
            <span className="hidden max-w-44 truncate md:block">{name}</span>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy text-sm font-medium text-white">{initials(name)}</span>
            <ChevronDown className="hidden size-4 text-muted sm:block" aria-hidden="true" />
          </>
        }
      >
        <p className="truncate px-3 pt-1.5 pb-2 text-[13px] text-muted">{email}</p>
        <MenuLink href="/pengaturan" icon={Settings}>
          Pengaturan
        </MenuLink>
        <MenuLink href="/bantuan" icon={CircleHelp}>
          Bantuan
        </MenuLink>
        <MenuButton icon={LogOut} onClick={signOut}>
          Keluar
        </MenuButton>
      </Menu>

      <dialog
        ref={drawer}
        aria-label="Menu"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className="m-0 h-dvh max-h-none w-[min(300px,86vw)] overscroll-contain bg-rail text-ink lg:hidden"
      >
        <div className="flex min-h-full flex-col">
          <div className="flex h-[65px] items-center justify-between pr-3 pl-9">
            <Logo />
            <IconButton icon={X} label="Tutup menu" onClick={() => drawer.current?.close()} />
          </div>
          {sidebar}
        </div>
      </dialog>
    </header>
  );
}
