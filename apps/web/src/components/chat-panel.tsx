"use client";
import type { ChatEvent } from "@knobase/core/chat/engine";
import { decodeEvents } from "@knobase/core/chat/sse";
import type { MessageSource } from "@knobase/core/db/schema/index";
import { RotateCcw, Send, Square } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { IconButton } from "./button";
import { controlClass } from "./field";
import { Markdown } from "./markdown";
import { Notice } from "./notice";
import { Sources } from "./sources";

type Turn = { role: "user" | "assistant"; text: string; sources?: MessageSource[]; answered?: boolean };
type Props = { projectId: string; botName: string; greeting: string; suggestions: string[]; note?: ReactNode; className?: string };

export function ChatPanel({ projectId, botName, greeting, suggestions, note, className = "" }: Props) {
  const router = useRouter();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [conversationId, setConversationId] = useState<string>();
  const [error, setError] = useState<string>();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [turns, error]);

  async function ask(question: string) {
    const message = question.trim();
    if (!message || busy) return;
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    setError(undefined);
    setDraft("");
    setTurns((list) => [...list, { role: "user", text: message }, { role: "assistant", text: "" }]);
    const patch = (change: (turn: Turn) => Turn) => setTurns((list) => list.with(-1, change(list.at(-1)!)));
    const dropEmpty = () => setTurns((list) => (list.at(-1)?.text === "" ? list.slice(0, -1) : list));

    const handle = (event: ChatEvent) => {
      if (event.type === "delta") patch((turn) => ({ ...turn, text: turn.text + event.text }));
      else if (event.type === "sources") patch((turn) => ({ ...turn, sources: event.sources }));
      else if (event.type === "done") {
        setConversationId(event.conversationId);
        patch((turn) => ({ ...turn, answered: event.answered }));
      } else setError(event.message);
    };

    try {
      const response = await fetch(`/api/projects/${projectId}/playground`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, conversationId }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const reply = (await response.json().catch(() => null)) as { error?: { message: string } } | null;
        setError(reply?.error?.message ?? "Jawaban gagal dimuat. Coba lagi.");
      } else {
        for await (const event of decodeEvents(response.body)) handle(event);
      }
    } catch {
      if (!controller.signal.aborted) setError("Koneksi terputus. Coba kirim lagi.");
    } finally {
      dropEmpty();
      if (abort.current === controller) {
        setBusy(false);
        // Memperbarui angka kredit di menu samping.
        router.refresh();
      }
    }
  }

  function reset() {
    abort.current?.abort();
    abort.current = null;
    setBusy(false);
    setTurns([]);
    setConversationId(undefined);
    setError(undefined);
    input.current?.focus();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void ask(draft);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void ask(draft);
  }

  return (
    <section aria-label={`Percakapan uji dengan ${botName}`} className={`flex min-h-0 flex-col bg-surface ${className}`}>
      <header className="flex items-center justify-between gap-2 border-b border-line py-2 pr-2 pl-5">
        <h2 className="min-w-0 truncate font-semibold">{botName}</h2>
        <IconButton icon={RotateCcw} label="Mulai percakapan baru" onClick={reset} disabled={turns.length === 0} />
      </header>
      {note}
      <div ref={log} role="log" aria-live="polite" aria-busy={busy} tabIndex={0} className="grow space-y-4 overflow-y-auto overscroll-contain px-5 py-5">
        <Bubble>{greeting}</Bubble>
        {turns.length === 0 && suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((text) => (
              <button
                key={text}
                type="button"
                onClick={() => void ask(text)}
                className="min-h-10 rounded-lg px-3 py-2 text-left text-sm text-accent-deep ring-1 ring-rule transition-colors ring-inset hover:bg-accent-soft"
              >
                {text}
              </button>
            ))}
          </div>
        )}
        {turns.map((turn, index) =>
          turn.role === "user" ? (
            <p key={index} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-accent-soft px-4 py-2.5 wrap-anywhere whitespace-pre-wrap">
              {turn.text}
            </p>
          ) : (
            <Bubble key={index}>
              {turn.text ? <Markdown>{turn.text}</Markdown> : <span className="text-muted">Sedang mencari jawaban</span>}
              {turn.sources && <Sources sources={turn.sources} />}
              {turn.answered === false && (
                <p className="mt-2 border-t border-line pt-2 text-[13px] text-warn">Jawabannya tidak ada di file project ini.</p>
              )}
            </Bubble>
          ),
        )}
        {error && <Notice kind="error">{error}</Notice>}
      </div>
      <form onSubmit={submit} className="flex items-end gap-2 border-t border-line p-3">
        <textarea
          ref={input}
          rows={1}
          value={draft}
          maxLength={2000}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          aria-label="Tulis pertanyaan"
          placeholder="Tulis pertanyaan"
          enterKeyHint="send"
          className={`${controlClass} field-sizing-content max-h-36 min-h-11 resize-none py-2.5`}
        />
        {busy ? (
          <IconButton icon={Square} label="Hentikan jawaban" onClick={() => abort.current?.abort()} className="size-11!" />
        ) : (
          <button
            type="submit"
            aria-label="Kirim"
            disabled={!draft.trim()}
            className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            <Send className="size-5" aria-hidden="true" />
          </button>
        )}
      </form>
    </section>
  );
}

const Bubble = ({ children }: { children: ReactNode }) => (
  <div className="w-fit max-w-[92%] rounded-2xl rounded-bl-md bg-wash px-4 py-2.5 wrap-anywhere">{children}</div>
);
