"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useSignOut } from "@/lib/auth-client";
import { IconButton } from "./button";
import { ChevronDown, CircleHelp, LogOut, MenuIcon, Search, Settings, X } from "./icons";
import { Logo } from "./logo";
import { Menu, MenuButton, MenuLink } from "./menu";
import { Bone, Bones } from "./skeleton";

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0]?.toUpperCase())
    .join("");

/** Di halaman Semua project daftarnya langsung tersaring; dari halaman lain, Enter membawanya ke sana. */
function ProjectSearch({ live }: { live: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(useSearchParams().get("cari") ?? "");
  const target = (text: string) => (text.trim() ? `/projects?cari=${encodeURIComponent(text.trim())}` : "/projects");
  return (
    <form
      role="search"
      className="min-w-0 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        if (!live) router.push(target(value));
      }}
    >
      <label className="relative block max-w-[470px]">
        <Search className="pointer-events-none absolute top-1/2 left-4.5 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          type="search"
          aria-label="Cari project"
          placeholder="Cari project"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            if (live) window.history.replaceState(null, "", target(event.target.value));
          }}
          className="h-12 w-full rounded-full bg-surface pr-4 pl-12 ring-1 ring-line ring-inset placeholder:text-muted"
        />
      </label>
    </form>
  );
}

const barClass =
  "sticky top-3 z-30 flex h-[68px] shrink-0 items-center gap-2 rounded-full bg-surface/75 px-2.5 shadow-card sm:top-4 sm:gap-3 lg:top-6";

export const TopBarBones = () => (
  <div className={barClass}>
    <Bones className="flex grow items-center justify-between gap-3">
      <Bone className="h-12 max-w-[470px] grow rounded-full!" />
      <Bone className="size-11 shrink-0 rounded-full!" />
    </Bones>
  </div>
);

export function TopBar({ name, email, sidebar }: { name: string; email: string; sidebar: ReactNode }) {
  const pathname = usePathname();
  const signOut = useSignOut();
  const drawer = useRef<HTMLDialogElement>(null);
  const onList = pathname === "/projects";

  // Berpindah halaman menutup laci.
  useEffect(() => drawer.current?.close(), [pathname]);

  return (
    <header data-sticky className={barClass}>
      <IconButton icon={MenuIcon} label="Buka menu" onClick={() => drawer.current?.showModal()} className="rounded-full! lg:hidden" />
      <ProjectSearch key={onList ? "daftar" : "lain"} live={onList} />
      <Menu
        label={`Akun ${name}`}
        className="flex items-center gap-3 rounded-full py-1 pr-1 pl-1 text-left transition-colors hover:bg-wash sm:pr-3"
        trigger={
          <>
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-forest text-sm font-semibold text-lime">{initials(name)}</span>
            <span className="hidden max-w-48 leading-tight md:block">
              <span className="block truncate text-sm font-semibold">{name}</span>
              <span className="block truncate text-[13px] text-muted">{email}</span>
            </span>
            <ChevronDown className="hidden size-4 text-muted sm:block" aria-hidden="true" />
          </>
        }
      >
        <p className="truncate px-3 pt-1.5 pb-2 text-[13px] text-muted md:hidden">{email}</p>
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
        className="m-0 h-dvh max-h-none w-[min(300px,86vw)] overscroll-contain bg-surface text-ink lg:hidden"
      >
        <div className="flex min-h-full flex-col">
          <div className="flex h-20 shrink-0 items-center justify-between pr-3 pl-5">
            <Logo />
            <IconButton icon={X} label="Tutup menu" onClick={() => drawer.current?.close()} />
          </div>
          {sidebar}
        </div>
      </dialog>
    </header>
  );
}
