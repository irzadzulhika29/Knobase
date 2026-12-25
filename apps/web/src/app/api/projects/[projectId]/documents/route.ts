import { listDocuments, MAX_FILE_BYTES, uploadDocument } from "@knobase/core/documents";
import { apiError, withWorkspace } from "@/lib/api";
import { toFileRow } from "@/lib/documents";
import { services } from "@/lib/server";

type Context = RouteContext<"/api/projects/[projectId]/documents">;

export async function GET(_request: Request, { params }: Context) {
  return withWorkspace(async ({ workspaceId }) => {
    const rows = await listDocuments(services().db, workspaceId, (await params).projectId);
    return Response.json({ documents: rows.map(toFileRow) });
  });
}

/** Satu file per permintaan, supaya kegagalan satu file tidak membatalkan yang lain. */
export async function POST(request: Request, { params }: Context) {
  return withWorkspace(async ({ workspaceId }) => {
    // Ditolak sebelum isinya dibaca ke memori. Kelonggaran 64 KB untuk pembungkus multipart.
    if (!(Number(request.headers.get("content-length")) <= MAX_FILE_BYTES + 65_536)) {
      return apiError(413, "too_large", "Ukuran file maksimal 20 MB.");
    }
    const file = (await request.formData().catch(() => null))?.get("file");
    if (!(file instanceof File)) return apiError(400, "invalid_body", "File tidak terbaca. Coba unggah lagi.");
    const { db, store, queue } = services();
    const document = await uploadDocument(
      { db, store, queue: await queue() },
      workspaceId,
      (await params).projectId,
      { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) },
    );
    return Response.json({ document: toFileRow(document) }, { status: 201 });
  });
}
