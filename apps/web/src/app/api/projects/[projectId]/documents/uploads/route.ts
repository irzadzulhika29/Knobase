import { beginUpload, finishUpload } from "@knobase/core/documents";
import { z } from "zod";
import { apiError, bodyTooLarge, withWorkspace } from "@/lib/api";
import { toFileRow } from "@/lib/documents";
import { runJobsAfterReply } from "@/lib/jobs";
import { services } from "@/lib/server";

/** Batas paket gratis Vercel, dalam detik. File diproses setelah balasan terkirim. */
export const maxDuration = 300;

type Context = RouteContext<"/api/projects/[projectId]/documents/uploads">;

const start = z.object({ name: z.string().max(1000), size: z.number().int().nonnegative() });
const finish = z.object({ documentId: z.uuid(), name: z.string().max(1000) });

async function read<T>(request: Request, schema: z.ZodType<T>): Promise<T | null> {
  if (bodyTooLarge(request, 8 * 1024)) return null;
  return schema.safeParse(await request.json().catch(() => null)).data ?? null;
}
const unreadable = () => apiError(400, "invalid_body", "File tidak terbaca. Coba unggah lagi.");

/** Meminta alamat unggah langsung ke penyimpanan. */
export async function POST(request: Request, { params }: Context) {
  return withWorkspace(async ({ workspaceId }) => {
    const file = await read(request, start);
    if (!file) return unreadable();
    const { db, store, queue } = services();
    return Response.json(await beginUpload({ db, store, queue: await queue() }, workspaceId, (await params).projectId, file));
  });
}

/** Mencatat file yang sudah sampai di penyimpanan. */
export async function PUT(request: Request, { params }: Context) {
  return withWorkspace(async ({ workspaceId }) => {
    const file = await read(request, finish);
    if (!file) return unreadable();
    const { db, store, queue } = services();
    const document = await finishUpload({ db, store, queue: await queue() }, workspaceId, (await params).projectId, file);
    runJobsAfterReply();
    return Response.json({ document: toFileRow(document) }, { status: 201 });
  });
}
