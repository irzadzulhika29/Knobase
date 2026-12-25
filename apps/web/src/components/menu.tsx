"use client";
import Link from "next/link";
import { type ReactNode, type ToggleEvent, useId, useRef } from "react";
import type { IconType } from "./icons";

const GAP = 6;
const EDGE = 8;

type PopoverProps = {
  label: string;
  trigger: ReactNode;
  children: (close: () => void) => ReactNode;
  align?: "start" | "end";
  /** Sisi yang dicoba lebih dulu; dibalik bila ruangnya tidak cukup. */
  side?: "top" | "bottom";
  width?: number;
  maxHeight?: number;
  className?: string;
  onClosed?: () => void;
};

/** Popover bawaan browser: tampil di lapisan teratas, jadi tidak terpotong area yang bisa digulir. */
export function Popover({ label, trigger, children, align = "end", side = "bottom", width = 224, maxHeight = 320, className = "", onClosed }: PopoverProps) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  function place(event: ToggleEvent<HTMLDivElement>) {
    if (event.newState !== "open" || !button.current) return;
    const { style, scrollHeight } = event.currentTarget;
    const box = button.current.getBoundingClientRect();
    // Lebar body, karena lebar html masih memuat jalur scrollbar (scrollbar-gutter).
    const viewport = document.body.clientWidth;
    const actualWidth = Math.min(width, viewport - EDGE * 2);
    style.width = `${actualWidth}px`;
    const left = align === "end" ? box.right - actualWidth : box.left;
    style.left = `${Math.max(EDGE, Math.min(left, viewport - actualWidth - EDGE))}px`;
    // Tinggi isi baru diketahui setelah tampil (event `toggle`); saat itu sisinya dipastikan.
    const room = { top: box.top - GAP - EDGE, bottom: window.innerHeight - box.bottom - GAP - EDGE };
    const other = side === "top" ? "bottom" : "top";
    const chosen = Math.min(scrollHeight, maxHeight) > room[side] && room[other] > room[side] ? other : side;
    // Ditambatkan ke tombol, jadi panel tumbuh menjauhinya saat isinya berganti.
    style.top = chosen === "bottom" ? `${box.bottom + GAP}px` : "auto";
    style.bottom = chosen === "top" ? `${window.innerHeight - box.top + GAP}px` : "auto";
    style.maxHeight = `${Math.min(maxHeight, room[chosen])}px`;
  }

  return (
    <>
      <button ref={button} type="button" popoverTarget={id} aria-label={label} className={className}>
        {trigger}
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        onBeforeToggle={place}
        onToggle={(event) => (event.newState === "open" ? place(event) : onClosed?.())}
        style={{ width, maxWidth: `calc(100vw - ${EDGE * 2}px)` }}
        className="fixed inset-auto m-0 overflow-y-auto overscroll-contain rounded-xl bg-surface p-1.5 text-ink shadow-float"
      >
        {children(() => panel.current?.hidePopover())}
      </div>
    </>
  );
}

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
