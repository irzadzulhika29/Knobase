"use client";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { type ReactNode, type ToggleEvent, useId, useRef } from "react";

const WIDTH = 224;
const GAP = 6;

type MenuProps = { label: string; trigger: ReactNode; children: ReactNode; align?: "start" | "end"; className?: string };

/** Popover bawaan browser: tampil di lapisan teratas, jadi tidak terpotong area yang bisa digulir. */
export function Menu({ label, trigger, children, align = "end", className = "" }: MenuProps) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);

  function place(event: ToggleEvent<HTMLDivElement>) {
    if (event.newState !== "open" || !button.current) return;
    const panel = event.currentTarget;
    const box = button.current.getBoundingClientRect();
    const left = align === "end" ? box.right - WIDTH : box.left;
    panel.style.left = `${Math.max(8, Math.min(left, window.innerWidth - WIDTH - 8))}px`;
    // Tinggi baru diketahui setelah tampil (event `toggle`); saat itu menu dibalik ke atas bila tidak muat.
    const fits = box.bottom + GAP + panel.offsetHeight <= window.innerHeight - 8;
    panel.style.top = `${fits ? box.bottom + GAP : Math.max(8, box.top - GAP - panel.offsetHeight)}px`;
  }

  return (
    <>
      <button ref={button} type="button" popoverTarget={id} aria-label={label} className={className}>
        {trigger}
      </button>
      <div
        id={id}
        popover="auto"
        onBeforeToggle={place}
        onToggle={place}
        onClick={(event) => event.currentTarget.hidePopover()}
        style={{ width: WIDTH }}
        className="fixed inset-auto m-0 max-h-80 overflow-y-auto rounded-xl bg-surface p-1.5 text-ink shadow-float"
      >
        {children}
      </div>
    </>
  );
}

const itemClass = (danger?: boolean) =>
  `flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-wash ${danger ? "text-danger" : ""}`;

type ItemProps = { icon?: LucideIcon; children: ReactNode; danger?: boolean };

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
