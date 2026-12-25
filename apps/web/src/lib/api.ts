import "server-only";
import { UserError } from "@knobase/core/errors";
import { getWorkspace } from "./session";

export const apiError = (status: number, code: string, message: string) => Response.json({ error: { code, message } }, { status });

/** Diperiksa sebelum isi permintaan dibaca ke memori. Tanpa content-length ukurannya tidak diketahui, jadi ditolak juga. */
export function bodyTooLarge(request: Request, maxBytes: number): boolean {
  const length = request.headers.get("content-length");
  return length === null || !(Number(length) <= maxBytes);
}

type Workspace = NonNullable<Awaited<ReturnType<typeof getWorkspace>>>;

/** Pembungkus route API dashboard: wajib masuk, dan `UserError` menjadi balasan 4xx. */
export async function withWorkspace(run: (workspace: Workspace) => Promise<Response>): Promise<Response> {
  const workspace = await getWorkspace();
  if (!workspace) return apiError(401, "unauthorized", "Sesimu sudah berakhir. Masuk lagi untuk melanjutkan.");
  try {
    return await run(workspace);
  } catch (error) {
    if (error instanceof UserError) return apiError(error.code === "not_found" ? 404 : 400, error.code, error.message);
    throw error;
  }
}
