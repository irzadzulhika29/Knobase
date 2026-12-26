"use client";
import { readableOn } from "@knobase/core/color";
import { type CSSProperties, useState } from "react";
import { Avatar } from "@/components/avatar";
import { MessageCircle, Send, X } from "@/components/icons";

export type PreviewBot = { botName: string; avatarUrl: string; greeting: string; suggestions: string[] };

/** Tiruan kecil widget di pojok halaman contoh. Widget aslinya butuh domain dan key yang sudah terdaftar. */
export function WidgetPreview({ color, bot }: { color: string; bot: PreviewBot }) {
  const [open, setOpen] = useState(true);
  const accent = { "--w": color, "--on-w": readableOn(color) } as CSSProperties;
  return (
    <div style={accent} className="relative h-[440px] overflow-clip rounded-2xl border border-rule bg-wash">
      <div aria-hidden="true">
        <div className="flex h-9 items-center gap-1.5 border-b border-line bg-surface px-3.5">
          <span className="size-2.5 rounded-full bg-rule" />
          <span className="size-2.5 rounded-full bg-rule" />
          <span className="size-2.5 rounded-full bg-rule" />
          <span className="ml-2 h-4 flex-1 rounded-full bg-wash" />
        </div>
        <div className="space-y-3 p-5">
          <div className="h-5 w-2/5 rounded-md bg-rule/70" />
          <div className="h-3 w-4/5 rounded bg-line" />
          <div className="h-3 w-3/5 rounded bg-line" />
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="h-28 rounded-xl bg-line" />
            <div className="h-28 rounded-xl bg-line" />
          </div>
          <div className="h-3 w-3/4 rounded bg-line" />
          <div className="h-3 w-1/2 rounded bg-line" />
        </div>
      </div>

      {open && (
        <div
          id="pratinjau-chat"
          role="group"
          aria-label={`Contoh chat dengan ${bot.botName}`}
          className="absolute right-4 bottom-[84px] flex h-[310px] w-[min(270px,calc(100%-2rem))] flex-col overflow-clip rounded-2xl bg-surface text-[13px] shadow-float transition-[opacity,translate] duration-150 starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none"
        >
          <p className="flex items-center gap-2.5 bg-(--w) px-3 py-2 text-sm font-semibold text-(--on-w)">
            <Avatar src={bot.avatarUrl} className="size-7" />
            <span className="truncate">{bot.botName}</span>
          </p>
          <div className="min-h-0 flex-1 space-y-2.5 overflow-hidden p-3">
            <p className="w-fit max-w-[88%] rounded-2xl rounded-bl-md bg-wash px-3 py-2 wrap-anywhere">{bot.greeting}</p>
            {bot.suggestions.slice(0, 2).map((question) => (
              <p key={question} className="w-fit max-w-full rounded-xl px-3 py-1.5 wrap-anywhere ring-1 ring-field ring-inset">
                {question}
              </p>
            ))}
          </div>
          <div aria-hidden="true" className="flex items-center gap-2 border-t border-line p-2.5">
            <span className="flex h-9 flex-1 items-center rounded-lg px-3 text-muted ring-1 ring-field ring-inset">Tulis pesan</span>
            <span className="grid size-9 place-items-center rounded-lg bg-(--w) text-(--on-w)">
              <Send className="size-4" />
            </span>
          </div>
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? "pratinjau-chat" : undefined}
        aria-label={open ? "Tutup pratinjau chat" : "Buka pratinjau chat"}
        onClick={() => setOpen(!open)}
        className="absolute right-4 bottom-4 grid size-[54px] place-items-center rounded-full bg-(--w) text-(--on-w) shadow-float transition-[scale] active:scale-95"
      >
        {open ? <X className="size-6" aria-hidden="true" /> : <MessageCircle className="size-6" aria-hidden="true" />}
      </button>
    </div>
  );
}
