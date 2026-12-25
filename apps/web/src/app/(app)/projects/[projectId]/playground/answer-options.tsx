"use client";
import type { AnswerOptions as Options } from "@knobase/core/personas";
import { useOptimistic, useState, useTransition } from "react";
import { AnswerFields } from "@/components/answer-fields";
import { SlidersHorizontal } from "@/components/icons";
import { Popover } from "@/components/menu";
import { Notice } from "@/components/notice";
import { saveAnswerOptionsAction } from "@/lib/actions";

/** Tombol di kiri kotak ketik. Tiap perubahan langsung tersimpan. */
export function AnswerOptions({ projectId, saved }: { projectId: string; saved: Options }) {
  const [value, apply] = useOptimistic(saved, (now, change: Partial<Options>) => ({ ...now, ...change }));
  const [error, setError] = useState<string>();
  const [, start] = useTransition();

  function change(patch: Partial<Options>) {
    setError(undefined);
    start(async () => {
      apply(patch);
      const result = await saveAnswerOptionsAction(projectId, patch);
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <Popover
      label="Atur hasil jawaban"
      side="top"
      align="start"
      width={330}
      maxHeight={480}
      className="mr-auto flex h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors hover:bg-wash"
      trigger={
        <>
          <SlidersHorizontal className="size-[18px]" aria-hidden="true" />
          <span className="max-sm:hidden">Hasil jawaban</span>
        </>
      }
    >
      {() => (
        <div className="p-3">
          <p className="mb-4 text-[13px] text-muted">Berlaku mulai jawaban berikutnya, di semua channel project ini</p>
          <AnswerFields value={value} onChange={change} />
          {error && (
            <Notice kind="error" className="mt-4">
              {error}
            </Notice>
          )}
        </div>
      )}
    </Popover>
  );
}
