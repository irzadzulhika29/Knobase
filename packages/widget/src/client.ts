import type { ChatEvent } from "@knobase/core/chat/engine";
import { decodeEvents } from "@knobase/core/chat/sse";

export type WidgetConfig = { botName: string; avatarUrl: string; greeting: string; suggestions: string[]; accentColor: string };

export class ApiError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export function createClient(options: { apiUrl: string; projectId: string; publishableKey: string }) {
  const base = `${options.apiUrl.replace(/\/+$/, "")}/v1/projects/${encodeURIComponent(options.projectId)}`;

  async function call(path: string, init: RequestInit = {}): Promise<Response> {
    const headers = { authorization: `Bearer ${options.publishableKey}`, ...init.headers };
    const response = await fetch(base + path, { ...init, headers });
    if (response.ok) return response;
    const body = (await response.json().catch(() => null)) as { error?: { code: string; message: string } } | null;
    throw new ApiError(body?.error?.code ?? "http_error", body?.error?.message ?? "Chat sedang bermasalah. Coba lagi nanti.");
  }

  return {
    async config(signal: AbortSignal): Promise<WidgetConfig> {
      return (await call("/widget-config", { signal })).json();
    },
    async *ask(message: string, conversationId: string | undefined, signal: AbortSignal): AsyncGenerator<ChatEvent> {
      const response = await call("/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, conversationId }),
        signal,
      });
      if (response.body) yield* decodeEvents(response.body);
    },
  };
}

export type Client = ReturnType<typeof createClient>;
