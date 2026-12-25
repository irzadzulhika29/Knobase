import type { Metadata } from "next";
import { headers } from "next/headers";
import { Sheet, SheetBody } from "@/components/sheet";
import { services } from "@/lib/server";
import { requireWorkspace } from "@/lib/session";
import { PasswordForm, WorkspaceForm } from "./settings-forms";

export const metadata: Metadata = { title: "Pengaturan" };

export default async function SettingsPage() {
  const { auth } = services();
  const { workspaceId, email } = await requireWorkspace();
  const organizations = await auth.api.listOrganizations({ headers: await headers() });
  const workspace = organizations.find((o) => o.id === workspaceId);

  return (
    <Sheet title="Pengaturan" description={`Kamu masuk sebagai ${email}.`}>
      <SheetBody className="max-w-2xl divide-y divide-line [&>section]:py-7 [&>section:first-child]:pt-1 [&>section:last-child]:pb-1">
        <section>
          <WorkspaceForm workspaceId={workspaceId} name={workspace?.name ?? ""} />
        </section>
        <section>
          <PasswordForm />
        </section>
      </SheetBody>
    </Sheet>
  );
}
