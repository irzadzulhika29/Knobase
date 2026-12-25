"use client";
import type { CatalogModel } from "@knobase/core/ai/catalog";
import { useOptimistic, useState, useTransition } from "react";
import { ArrowLeft, Check, ChevronDown, ChevronRight } from "@/components/icons";
import { Popover } from "@/components/menu";
import { saveModelAction } from "@/lib/actions";

type Model = CatalogModel & { available: boolean };
type Props = { projectId: string; models: Model[]; current: string };

const row = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors";

/** Tombol nama model di kotak ketik. Model utama tampil lebih dulu, sisanya dikelompokkan di "Model lain". */
export function ModelPicker({ projectId, models, current }: Props) {
  const [selected, setSelected] = useOptimistic(current);
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState<string>();
  const [, start] = useTransition();

  const active = models.find((model) => model.id === selected);
  const featured = models.filter((model) => model.available && model.featured);
  const main = active && !featured.includes(active) ? [active, ...featured] : featured;
  const makers = Map.groupBy(models, (model) => model.maker);

  function choose(id: string) {
    setError(undefined);
    if (id === selected) return;
    start(async () => {
      setSelected(id);
      const result = await saveModelAction(projectId, id);
      if (!result.ok) setError(result.message);
    });
  }

  const option = (model: Model, close: () => void, detailed: boolean) => (
    <li key={model.id}>
      <button
        type="button"
        aria-pressed={model.id === selected}
        disabled={!model.available}
        onClick={() => {
          choose(model.id);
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
        <Check className={`size-[18px] shrink-0 text-accent-deep ${model.id === selected ? "" : "invisible"}`} aria-hidden="true" />
      </button>
    </li>
  );

  return (
    <>
      {error && (
        <p role="alert" className="min-w-0 text-[13px] text-danger">
          {error}
        </p>
      )}
      <Popover
        label={`Model AI: ${active?.label ?? "belum dipilih"}`}
        side="top"
        width={360}
        maxHeight={520}
        onClosed={() => setShowAll(false)}
        className="flex h-10 min-w-0 items-center gap-1.5 rounded-xl px-3 text-sm font-medium transition-colors hover:bg-wash"
        trigger={
          <>
            <span className="truncate">{active?.label ?? "Pilih model"}</span>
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
              <p className="px-3 pt-2 pb-1.5 text-[13px] text-muted">Berlaku di semua channel project ini</p>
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
    </>
  );
}
