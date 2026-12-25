"use client";
import type { AnswerOptions as Options } from "@knobase/core/personas";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { ChatPanel } from "@/components/chat-panel";
import { type ModelOption, ModelPicker } from "@/components/model-picker";
import { AnswerOptions } from "./answer-options";

type Props = {
  projectId: string;
  bot: { botName: string; greeting: string; suggestions: string[] };
  answers: Options;
  models: ModelOption[];
  savedModel: string;
  note: ReactNode;
};

/** Model yang dipilih di sini hanya untuk mencoba; yang dipakai pelanggan disimpan lewat Persona. */
export function PlaygroundChat({ projectId, bot, answers, models, savedModel, note }: Props) {
  const [trial, setTrial] = useState<string>();
  const persona = (
    <Link href={`/projects/${projectId}/persona`} className="font-medium text-accent-deep underline underline-offset-2">
      Persona
    </Link>
  );
  const nameOf = (id: string) => models.find((model) => model.id === id)?.label ?? id;
  return (
    <ChatPanel
      projectId={projectId}
      {...bot}
      modelId={trial}
      note={
        <>
          {note}
          {trial && (
            <p role="status" className="mx-5 mt-4 rounded-xl bg-wash px-3.5 py-3 text-sm text-soft">
              Kamu sedang mencoba {nameOf(trial)}. Pelanggan tetap dijawab {nameOf(savedModel)} sampai kamu menggantinya di {persona}.
            </p>
          )}
        </>
      }
      tools={
        <>
          <AnswerOptions projectId={projectId} saved={answers} />
          <ModelPicker
            look="compact"
            models={models}
            value={trial ?? savedModel}
            onChange={(id) => setTrial(id === savedModel ? undefined : id)}
            note={<>Hanya untuk mencoba di sini. Model untuk pelanggan diatur di {persona}.</>}
          />
        </>
      }
      className="h-[max(440px,calc(100dvh-15.5rem))]"
    />
  );
}
