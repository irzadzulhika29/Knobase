import { getWorkspaceName } from "@knobase/core/auth";
import type { Metadata } from "next";
import { Sheet, SheetBody } from "@/components/sheet";
import { services } from "@/lib/server";
import { requireWorkspace } from "@/lib/session";
import { PasswordForm, WorkspaceForm } from "./settings-forms";

export const metadata: Metadata = { title: "Pengaturan" };

export default async function SettingsPage() {
  const { workspaceId } = await requireWorkspace();
  const name = await getWorkspaceName(services().db, workspaceId);

  return (
    <Sheet title="Pengaturan">
      <SheetBody className="max-w-2xl divide-y divide-line [&>section]:py-7 [&>section:first-child]:pt-1 [&>section:last-child]:pb-1">
        <section>
          <WorkspaceForm name={name} />
        </section>
        <section>
          <PasswordForm />
        </section>
      </SheetBody>
    </Sheet>
  );
}
