"use client";
import type { CatalogModel } from "@knobase/core/ai/catalog";
import { useState, useTransition } from "react";
import { Notice } from "@/components/notice";
import { saveModelAction } from "@/lib/actions";

type Props = { projectId: string; models: (CatalogModel & { available: boolean })[]; current: string };

export function ModelPicker({ projectId, models, current }: Props) {
  const [selected, setSelected] = useState(current);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function choose(id: string) {
    const previous = selected;
    setSelected(id);
    setError(undefined);
    start(async () => {
      const result = await saveModelAction(projectId, id);
      if (result.ok) return;
      setSelected(previous);
      setError(result.message);
    });
  }

  return (
    <section className="shrink-0 rounded-card bg-surface p-6 shadow-card xl:w-[350px]">
      <fieldset disabled={pending}>
        <legend className="font-display text-xl font-bold">Model AI</legend>
        <p className="mt-1 text-sm text-muted">Berlaku untuk semua channel project ini. Pilihan langsung tersimpan.</p>
        <div className="mt-4 space-y-2">
          {models.map((model) => (
            <label key={model.id} className={`flex gap-3 rounded-xl p-3.5 ring-1 ring-line transition-colors ring-inset has-checked:bg-accent-soft has-checked:ring-accent-deep ${model.available ? "cursor-pointer" : "text-muted"}`}>
              <input
                type="radio"
                name="model"
                value={model.id}
                checked={selected === model.id}
                disabled={!model.available}
                onChange={() => choose(model.id)}
                className="mt-0.5 size-[18px] shrink-0 accent-accent-deep"
              />
              <span className="min-w-0 grow">
                <span className="flex justify-between gap-3">
                  <span className="font-medium">{model.label}</span>
                  <span className="shrink-0 text-sm text-muted tabular-nums">{model.credits} kredit</span>
                </span>
                <span className="mt-0.5 block text-[13px] text-muted">
                  {model.available ? model.description : "Belum aktif. API key provider ini belum dipasang di server."}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && (
        <Notice kind="error" className="mt-4">
          {error}
        </Notice>
      )}
    </section>
  );
}
