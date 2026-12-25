import { listApiKeys } from "@knobase/core/api-keys";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { IconTile } from "@/components/icon-tile";
import { Camera, Globe, type IconType, MessageCircle } from "@/components/icons";
import { Sheet } from "@/components/sheet";
import { services } from "@/lib/server";
import { requireProject } from "@/lib/session";

export const metadata: Metadata = { title: "Channel" };

export default async function ChannelPage({ params }: PageProps<"/projects/[projectId]/channel">) {
  const { workspaceId, project } = await requireProject((await params).projectId);
  const keys = await listApiKeys(services().db, workspaceId, project.id);
  const publicKeys = keys.filter((key) => key.kind === "pk");
  const ready = publicKeys.length > 0 && project.allowedOrigins.length > 0;
  const used = publicKeys.some((key) => key.lastUsedAt);

  return (
    <Sheet title="Channel" description="Satu persona dan satu kumpulan file untuk semua tempat pelangganmu bertanya.">
      <ul>
        <Channel
          icon={Globe}
          name="Website"
          status={!ready ? "Belum dipasang" : used ? "Terpasang" : "Siap dipasang"}
          active={ready}
          action={
            <ButtonLink href={`/projects/${project.id}/pemasangan`} variant="secondary" size="sm">
              {ready ? "Atur pemasangan" : "Pasang di website"}
            </ButtonLink>
          }
        >
          {ready
            ? `Berlaku di ${project.allowedOrigins.length === 1 ? project.allowedOrigins[0] : `${project.allowedOrigins.length} domain`}.`
            : "Tombol chat di pojok halaman, dipasang dengan satu baris kode."}
        </Channel>
        <Channel icon={MessageCircle} name="WhatsApp" status="Segera hadir">
          Bot membalas pesan yang masuk ke nomor WhatsApp Business milikmu.
        </Channel>
        <Channel icon={Camera} name="Instagram" status="Segera hadir">
          Bot membalas DM yang masuk ke akun Instagram profesional milikmu.
        </Channel>
      </ul>
    </Sheet>
  );
}

type Props = { icon: IconType; name: string; status: string; active?: boolean; action?: ReactNode; children: ReactNode };

const Channel = ({ icon, name, status, active = false, action, children }: Props) => (
  <li className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line px-5 py-5 first:border-0 md:px-6">
    <IconTile icon={icon} tone={active ? "green" : "plain"} />
    <div className="min-w-0 flex-1 basis-56">
      <h2 className="font-semibold">
        {name}
        <span className={`ml-3 text-[13px] font-normal ${active ? "text-ok" : "text-muted"}`}>{status}</span>
      </h2>
      <p className="mt-0.5 text-sm wrap-anywhere text-muted">{children}</p>
    </div>
    {action}
  </li>
);
