import { listDocuments, MAX_FILE_BYTES, uploadDocument } from "@knobase/core/documents";
import { apiError, bodyTooLarge, withWorkspace } from "@/lib/api";
import { toFileRow } from "@/lib/documents";
import { runJobsAfterReply } from "@/lib/jobs";
import { services } from "@/lib/server";

/** Batas paket gratis Vercel, dalam detik. File diproses setelah balasan terkirim. */
export const maxDuration = 300;

type Context = RouteContext<"/api/projects/[projectId]/documents">;

export async function GET(_request: Request, { params }: Context) {
  return withWorkspace(async ({ workspaceId }) => {
    const rows = await listDocuments(services().db, workspaceId, (await params).projectId);
    // Halaman File bertanya terus selama ada yang diproses, jadi job yang perlu dicoba lagi ikut terangkat.
    if (rows.some((row) => row.status === "queued" || row.status === "processing")) runJobsAfterReply();
    return Response.json({ documents: rows.map(toFileRow) });
  });
}

/** Satu file per permintaan, supaya kegagalan satu file tidak membatalkan yang lain. */
export async function POST(request: Request, { params }: Context) {
  return withWorkspace(async ({ workspaceId }) => {
    // Kelonggaran 64 KB untuk pembungkus multipart.
    if (bodyTooLarge(request, MAX_FILE_BYTES + 65_536)) return apiError(413, "too_large", "Ukuran file maksimal 20 MB.");
    const file = (await request.formData().catch(() => null))?.get("file");
    if (!(file instanceof File)) return apiError(400, "invalid_body", "File tidak terbaca. Coba unggah lagi.");
    const { db, store, queue } = services();
    const document = await uploadDocument(
      { db, store, queue: await queue() },
      workspaceId,
      (await params).projectId,
      { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) },
    );
    runJobsAfterReply();
    return Response.json({ document: toFileRow(document) }, { status: 201 });
  });
}
