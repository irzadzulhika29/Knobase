"use client";
import { type ReactNode, type ToggleEvent, useId, useRef } from "react";

const GAP = 6;
const EDGE = 8;

export type Placement = {
  align?: "start" | "end";
  /** Sisi yang dicoba lebih dulu; dibalik bila ruangnya tidak cukup. */
  side?: "top" | "bottom";
  /** Tanpa ini, panel selebar tombolnya. */
  width?: number;
  maxHeight?: number;
};

export const panelClass = "popover fixed inset-auto m-0 overflow-y-auto overscroll-contain rounded-xl bg-surface p-1.5 text-ink shadow-float";

/** Popover bawaan browser yang ditambatkan ke tombolnya: tampil di lapisan teratas, jadi tidak terpotong area yang bisa digulir. */
export function useAnchoredPopover<T extends HTMLElement = HTMLDivElement>({ align = "end", side = "bottom", width, maxHeight = 320 }: Placement) {
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<T>(null);

  function place() {
    if (!button.current || !panel.current) return;
    const { style, scrollHeight } = panel.current;
    const box = button.current.getBoundingClientRect();
    // Lebar body, karena lebar html masih memuat jalur scrollbar (scrollbar-gutter).
    const viewport = document.body.clientWidth;
    const actualWidth = Math.min(width ?? box.width, viewport - EDGE * 2);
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
    style.transformOrigin = `${chosen === "bottom" ? "top" : "bottom"} ${align === "end" ? "right" : "left"}`;
  }

  /** Panel tidak ikut menggulir, jadi ditutup saat tombolnya bergeser. */
  function closeOnScroll() {
    const listening = new AbortController();
    const { signal } = listening;
    document.addEventListener(
      "scroll",
      ({ target }) => {
        if ((target as Node).contains(button.current)) panel.current?.hidePopover();
      },
      { capture: true, signal },
    );
    panel.current?.addEventListener("beforetoggle", () => listening.abort(), { signal });
  }

  return { button, panel, place, closeOnScroll };
}

type Props = Placement & {
  label: string;
  trigger: ReactNode;
  children: (close: () => void) => ReactNode;
  className?: string;
  onOpen?: () => void;
};

export function Popover({ label, trigger, children, className = "", onOpen, width = 224, ...placement }: Props) {
  const id = useId();
  const { button, panel, place, closeOnScroll } = useAnchoredPopover({ width, ...placement });

  function onToggle(event: ToggleEvent) {
    if (event.newState !== "open") return;
    place();
    closeOnScroll();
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
        onBeforeToggle={(event) => {
          if (event.newState !== "open" || event.target !== event.currentTarget) return;
          onOpen?.();
          place();
        }}
        onToggle={(event) => event.target === event.currentTarget && onToggle(event)}
        className={panelClass}
      >
        {children(() => panel.current?.hidePopover())}
      </div>
    </>
  );
}
