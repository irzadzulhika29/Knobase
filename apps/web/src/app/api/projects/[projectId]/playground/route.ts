import { chat } from "@knobase/core/chat/engine";
import { encodeEvents, SSE_HEADERS } from "@knobase/core/chat/sse";
import { z } from "zod";
import { apiError, bodyTooLarge, withWorkspace } from "@/lib/api";
import { services } from "@/lib/server";

const body = z.object({ message: z.string().max(20_000), conversationId: z.string().optional(), modelId: z.string().max(80).optional() });

export async function POST(request: Request, { params }: RouteContext<"/api/projects/[projectId]/playground">) {
  return withWorkspace(async ({ workspaceId }) => {
    if (bodyTooLarge(request, 32 * 1024)) return apiError(413, "too_large", "Pesannya terlalu panjang.");
    const input = body.safeParse(await request.json().catch(() => null));
    if (!input.success) return apiError(400, "invalid_body", "Pesan tidak terbaca.");
    const { db, ai, vectors, env } = services();
    const abort = new AbortController();
    request.signal.addEventListener("abort", () => abort.abort(), { once: true });
    const events = chat(
      { db, ai, vectors, monthlyCredits: env.MONTHLY_CREDITS },
      { workspaceId, projectId: (await params).projectId, channel: "playground", signal: abort.signal, ...input.data },
    );
    const first = await events.next();
    if (first.done) return new Response(null, { status: 204 });
    return new Response(encodeEvents(first.value, events, () => abort.abort()), { headers: SSE_HEADERS });
  });
}
