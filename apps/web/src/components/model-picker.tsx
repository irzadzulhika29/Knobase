"use client";
import type { CatalogModel } from "@knobase/core/ai/catalog";
import { type ReactNode, useState } from "react";
import { ArrowLeft, Check, ChevronDown, ChevronRight } from "@/components/icons";
import { Popover } from "@/components/menu";

export type ModelOption = CatalogModel & { available: boolean };
type Props = {
  models: ModelOption[];
  value: string;
  onChange: (id: string) => void;
  note: ReactNode;
  /** `field` tampil seperti kolom formulir, `compact` seperti tombol kecil di kotak ketik. */
  look: "field" | "compact";
};

const LOOK = {
  compact: "h-10 min-w-0 rounded-xl px-3 hover:bg-wash",
  field: "min-h-11 w-full rounded-xl px-3.5 py-2.5 ring-1 ring-field ring-inset hover:bg-wash",
};

const row = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors";

/** Model utama tampil lebih dulu, sisanya dikelompokkan di "Model lain". */
export function ModelPicker({ models, value, onChange, note, look }: Props) {
  const [showAll, setShowAll] = useState(false);
  const active = models.find((model) => model.id === value);
  const featured = models.filter((model) => model.available && model.featured);
  const main = active && !featured.includes(active) ? [active, ...featured] : featured;
  const makers = Map.groupBy(models, (model) => model.maker);

  const option = (model: ModelOption, close: () => void, detailed: boolean) => (
    <li key={model.id}>
      <button
        type="button"
        aria-pressed={model.id === value}
        disabled={!model.available}
        onClick={() => {
          onChange(model.id);
          close();
        }}
        className={`${row} enabled:hover:bg-wash disabled:text-muted aria-pressed:bg-accent-soft`}
      >
        <span className="min-w-0 grow">
          <span className="block font-medium">{model.label}</span>
          {(detailed || !model.available) && (
            <span className="mt-0.5 block text-[13px] leading-snug text-muted">
              {model.available ? model.description : "Belum aktif. API key-nya belum dipasang di server."}
            </span>
          )}
        </span>
        <span className="shrink-0 text-[13px] text-muted tabular-nums">{model.credits} kredit</span>
        <Check className={`size-[18px] shrink-0 text-accent-deep ${model.id === value ? "" : "invisible"}`} aria-hidden="true" />
      </button>
    </li>
  );

  return (
    <Popover
      label={`Model AI: ${active?.label ?? "belum dipilih"}`}
      side={look === "field" ? "bottom" : "top"}
      align={look === "field" ? "start" : "end"}
      width={look === "field" ? 420 : 360}
      maxHeight={520}
      onClosed={() => setShowAll(false)}
      className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${LOOK[look]}`}
      trigger={
        <>
          <span className="truncate">{active?.label ?? "Pilih model"}</span>
          {look === "field" && active && <span className="ml-auto shrink-0 font-normal text-muted">{active.credits} kredit per balasan</span>}
          <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
        </>
      }
    >
      {(close) =>
        showAll ? (
          <>
            <button type="button" autoFocus onClick={() => setShowAll(false)} className={`${row} sticky -top-1.5 bg-surface py-3 font-medium hover:bg-wash`}>
              <ArrowLeft className="size-[18px] shrink-0" aria-hidden="true" />
              Model utama
            </button>
            {[...makers].map(([maker, list]) => (
              <section key={maker} aria-label={maker} className="mt-1 border-t border-line pt-1">
                <h3 className="px-3 pt-2 pb-1 text-[13px] font-medium text-muted">{maker}</h3>
                <ul>{list.map((model) => option(model, close, false))}</ul>
              </section>
            ))}
          </>
        ) : (
          <>
            <p className="px-3 pt-2 pb-1.5 text-[13px] text-muted">{note}</p>
            <ul>{main.map((model) => option(model, close, true))}</ul>
            <div className="sticky -bottom-1.5 -mb-1.5 border-t border-line bg-surface py-1.5">
              <button type="button" autoFocus onClick={() => setShowAll(true)} className={`${row} font-medium hover:bg-wash`}>
                <span className="grow">Model lain</span>
                <ChevronRight className="size-[18px] text-muted" aria-hidden="true" />
              </button>
            </div>
          </>
        )
      }
    </Popover>
  );
}
