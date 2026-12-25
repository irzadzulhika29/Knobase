import { chatIsSimulated, isAvailable, MODEL_CATALOG, searchIsSimulated } from "@knobase/core/ai/catalog";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Sheet, SheetBody } from "@/components/sheet";
import { services } from "@/lib/server";
import { requireWorkspace } from "@/lib/session";
import { PasswordForm, WorkspaceForm } from "./settings-forms";

export const metadata: Metadata = { title: "Pengaturan" };

export default async function SettingsPage() {
  const { auth, env } = services();
  const { workspaceId, email } = await requireWorkspace();
  const organizations = await auth.api.listOrganizations({ headers: await headers() });
  const workspace = organizations.find((o) => o.id === workspaceId);
  const ready = MODEL_CATALOG.filter((model) => isAvailable(env, model)).length;

  return (
    <Sheet title="Pengaturan" description={`Kamu masuk sebagai ${email}.`}>
      <SheetBody className="max-w-2xl divide-y divide-line [&>section]:py-7 [&>section:first-child]:pt-1 [&>section:last-child]:pb-1">
        <section>
          <WorkspaceForm workspaceId={workspaceId} name={workspace?.name ?? ""} />
        </section>
        <section>
          <PasswordForm />
        </section>
        <section>
          <h2 className="font-display text-lg font-bold">Layanan AI</h2>
          <p className="mt-1 text-sm text-muted">Diatur pemilik server lewat file .env, bukan dari halaman ini.</p>
          <dl className="mt-4 space-y-3 text-[15px]">
            <div>
              <dt className="text-sm text-muted">Pencarian file</dt>
              <dd>{searchIsSimulated(env) ? "Mode simulasi (mencocokkan kata)" : `bge-m3 dan Pinecone${env.RERANK === "on" ? ", dengan pengurutan ulang" : ""}`}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Penyimpanan file</dt>
              <dd>{env.SUPABASE_URL ? "Supabase Storage" : "Folder di server ini"}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Model jawaban</dt>
              <dd>{chatIsSimulated(env) ? "Mode simulasi (menyalin isi file)" : `${ready} model aktif, dipilih di Playground tiap project`}</dd>
            </div>
          </dl>
        </section>
      </SheetBody>
    </Sheet>
  );
}
