import "server-only";
import { UserError } from "@knobase/core/errors";
import { getWorkspace } from "./session";

export const apiError = (status: number, code: string, message: string) => Response.json({ error: { code, message } }, { status });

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
