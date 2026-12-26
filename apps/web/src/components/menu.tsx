"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import type { IconType } from "./icons";
import { Popover } from "./popover";

type MenuProps = { label: string; trigger: ReactNode; children: ReactNode; align?: "start" | "end"; className?: string };

/** Daftar aksi; memilih salah satunya menutup menu. */
export const Menu = ({ children, ...rest }: MenuProps) => (
  <Popover {...rest}>{(close) => <div onClick={close}>{children}</div>}</Popover>
);

const itemClass = (danger?: boolean) =>
  `flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-wash ${danger ? "text-danger" : ""}`;

type ItemProps = { icon?: IconType; children: ReactNode; danger?: boolean };

export function MenuButton({ icon: Icon, children, danger, onClick }: ItemProps & { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={itemClass(danger)}>
      {Icon && <Icon className="size-[18px] shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function MenuLink({ icon: Icon, children, href, current }: ItemProps & { href: string; current?: boolean }) {
  return (
    <Link href={href} aria-current={current ? "page" : undefined} className={`${itemClass()} aria-[current]:font-semibold`}>
      {Icon && <Icon className="size-[18px] shrink-0" aria-hidden="true" />}
      <span className="min-w-0 truncate">{children}</span>
    </Link>
  );
}
