"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { Card, Swoosh } from "@/components/card";
import { Dialog } from "@/components/dialog";
import { TextField } from "@/components/field";
import { IconTile } from "@/components/icon-tile";
import { Bot, Ellipsis, Pencil, Trash2 } from "@/components/icons";
import { Menu, MenuButton } from "@/components/menu";
import { Notice } from "@/components/notice";
import { EmptyState, PageHeader } from "@/components/sheet";
import { deleteProjectAction } from "@/lib/actions";
import { formatDate } from "@/lib/format";
import { NameForm, NewProjectButton } from "./name-form";

type Project = { id: string; name: string; files: number; model: string; createdAt: string };
type Open = { kind: "rename" | "delete"; project: Project };

export function ProjectList({ projects }: { projects: Project[] }) {
  // Kotak pencariannya ada di bilah atas.
  const query = useSearchParams().get("cari") ?? "";
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);
  const shown = projects.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <PageHeader title="Semua project" description="Satu project adalah satu chatbot dengan satu endpoint." actions={<NewProjectButton />} />

      {projects.length === 0 ? (
        <Card>
          <EmptyState title="Buat project pertamamu" action={<NewProjectButton size="md" />}>
            Isi dengan file bisnismu, atur personanya, lalu pasang di website lewat satu endpoint.
          </EmptyState>
        </Card>
      ) : shown.length === 0 ? (
        <Card>
          <EmptyState title="Tidak ada yang cocok">Tidak ada project dengan nama &ldquo;{query}&rdquo;.</EmptyState>
        </Card>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 2xl:grid-cols-3">
          {shown.map((project) => (
            <li key={project.id}>
              <Card className="isolate h-full p-6">
                <Swoosh />
                <div className="flex items-start gap-3">
                  <IconTile icon={Bot} />
                  <h2 className="min-w-0 grow self-center font-display text-lg leading-snug font-bold wrap-anywhere">
                    <Link href={`/projects/${project.id}/file`} className="after:absolute after:inset-0 after:rounded-card">
                      {project.name}
                    </Link>
                  </h2>
                  <Menu
                    label={`Aksi untuk ${project.name}`}
                    className="relative z-[1] -mt-1 -mr-2 grid size-10 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-line hover:text-ink"
                    trigger={<Ellipsis className="size-5" aria-hidden="true" />}
                  >
                    <MenuButton icon={Pencil} onClick={() => setOpen({ kind: "rename", project })}>
                      Ubah nama
                    </MenuButton>
                    <MenuButton icon={Trash2} danger onClick={() => setOpen({ kind: "delete", project })}>
                      Hapus project
                    </MenuButton>
                  </Menu>
                </div>
                <p className="mt-5 font-display text-[32px] leading-none font-bold">
                  {project.files} <span className="text-base font-medium text-soft">file</span>
                </p>
                <p className="mt-4 text-sm text-soft">
                  {project.model}, dibuat {formatDate(project.createdAt)}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open !== null} onClose={close} title={open?.kind === "delete" ? `Hapus ${open.project.name}?` : "Ubah nama project"}>
        {open?.kind === "delete" && <DeleteForm project={open.project} onDone={close} />}
        {open?.kind === "rename" && <NameForm project={open.project} onDone={close} />}
      </Dialog>
    </>
  );
}

function DeleteForm({ project, onDone }: { project: Project; onDone: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [typed, setTyped] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    start(async () => {
      const result = await deleteProjectAction(project.id);
      if (!result.ok) return setError(result.message);
      onDone();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <p className="text-sm text-soft">
        Semua file, riwayat percakapan, dan API key project ini ikut terhapus. Widget yang sudah terpasang akan berhenti menjawab. Tindakan
        ini tidak bisa dibatalkan.
      </p>
      <TextField
        label={`Ketik "${project.name}" untuk melanjutkan`}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        autoFocus
        autoComplete="off"
      />
      {error && <Notice kind="error">{error}</Notice>}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>
          Batal
        </Button>
        <Button type="submit" variant="danger" pending={pending} disabled={typed.trim() !== project.name}>
          Hapus project
        </Button>
      </div>
    </form>
  );
}
