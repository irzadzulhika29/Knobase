"use client";
import type { ChatEvent } from "@knobase/core/chat/engine";
import { decodeEvents } from "@knobase/core/chat/sse";
import type { MessageSource } from "@knobase/core/db/schema/index";
import { useRouter } from "next/navigation";
import { type FormEvent, type KeyboardEvent, type ReactNode, type UIEvent, useEffect, useRef, useState } from "react";
import { Avatar } from "./avatar";
import { BotBubble, UnansweredNote, UserBubble } from "./bubble";
import { IconButton } from "./button";
import { ArrowUp, RotateCcw, Square } from "./icons";
import { Markdown } from "./markdown";
import { Notice } from "./notice";
import { Sources } from "./sources";

type Turn = { role: "user" | "assistant"; text: string; sources?: MessageSource[]; answered?: boolean };
type Props = {
  projectId: string;
  botName: string;
  avatarUrl: string;
  greeting: string;
  suggestions: string[];
  modelId?: string;
  /** Selalu tampak di atas percakapan. */
  note?: ReactNode;
  /** Ikut menggulir bersama percakapan, supaya di HP tidak memakan ruangnya. */
  intro?: ReactNode;
  tools?: ReactNode;
  className?: string;
};

/** Lebar baca percakapan; panelnya sendiri boleh selebar halaman. */
const column = "mx-auto w-full max-w-[860px]";

export function ChatPanel({ projectId, botName, avatarUrl, greeting, suggestions, modelId, note, intro, tools, className = "" }: Props) {
  const router = useRouter();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [conversationId, setConversationId] = useState<string>();
  const [error, setError] = useState<string>();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController>(null);
  const log = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const lastTop = useRef(0);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (follow.current && turns.length > 0) log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [turns, error]);

  /** Menggulir ke atas menghentikan ikutan jawaban; kembali ke bawah menyambungnya lagi. */
  function onScroll({ currentTarget: { scrollTop, scrollHeight, clientHeight } }: UIEvent<HTMLDivElement>) {
    if (scrollHeight - scrollTop - clientHeight < 48) follow.current = true;
    else if (scrollTop < lastTop.current) follow.current = false;
    lastTop.current = scrollTop;
  }

  async function ask(question: string) {
    const message = question.trim();
    if (!message || busy) return;
    const controller = new AbortController();
    abort.current = controller;
    follow.current = true;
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
        body: JSON.stringify({ message, conversationId, modelId }),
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
    <section aria-label={`Percakapan uji dengan ${botName}`} className={`flex min-h-0 flex-col overflow-clip rounded-card bg-surface shadow-card ${className}`}>
      <header className="flex items-center justify-between gap-2 border-b border-line py-2.5 pr-3 pl-5">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar src={avatarUrl} className="size-9" />
          <h2 className="min-w-0 truncate font-display text-lg font-bold">{botName}</h2>
        </div>
        <IconButton icon={RotateCcw} label="Mulai percakapan baru" onClick={reset} disabled={turns.length === 0} />
      </header>
      {note}
      <div ref={log} onScroll={onScroll} role="log" aria-live="polite" aria-busy={busy} tabIndex={0} className="grow scroll-smooth overflow-y-auto overscroll-contain px-5 py-5">
        <div className={`${column} space-y-4`}>
          {intro}
          <BotBubble>{greeting}</BotBubble>
          {turns.length === 0 && suggestions.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {suggestions.map((text) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => void ask(text)}
                  className="min-h-10 rounded-xl px-3 py-2 text-left text-sm text-accent-deep ring-1 ring-rule transition-colors ring-inset hover:bg-accent-soft"
                >
                  {text}
                </button>
              ))}
            </div>
          )}
          {turns.map((turn, index) =>
            turn.role === "user" ? (
              <UserBubble key={index}>{turn.text}</UserBubble>
            ) : (
              <BotBubble key={index}>
                {turn.text ? <Markdown>{turn.text}</Markdown> : <span className="text-muted">Sedang mencari jawaban</span>}
                {turn.sources && <Sources sources={turn.sources} />}
                {turn.answered === false && <UnansweredNote projectId={projectId} />}
              </BotBubble>
            ),
          )}
          {error && <Notice kind="error">{error}</Notice>}
        </div>
      </div>
      <form onSubmit={submit} className="px-3 pb-3 sm:px-5 sm:pb-4">
        <div className={`${column} flex items-end gap-1 rounded-2xl bg-surface p-1.5 shadow-card ring-1 ring-field transition-shadow ring-inset focus-within:ring-2 focus-within:ring-accent-deep ${tools ? "max-sm:flex-wrap" : ""}`}>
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
            className={`field-sizing-content max-h-40 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 outline-none placeholder:text-muted ${tools ? "max-sm:basis-full" : ""}`}
          />
          {tools}
          {busy ? (
            <IconButton icon={Square} label="Hentikan jawaban" onClick={() => abort.current?.abort()} />
          ) : (
            <button
              type="submit"
              aria-label="Kirim"
              disabled={!draft.trim()}
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              <ArrowUp className="size-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
