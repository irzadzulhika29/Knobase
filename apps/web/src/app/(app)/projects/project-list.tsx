"use client";
import { Bot, Ellipsis, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { TextField } from "@/components/field";
import { Menu, MenuButton } from "@/components/menu";
import { Notice } from "@/components/notice";
import { EmptyState, SearchField, Sheet, Toolbar } from "@/components/sheet";
import { createProjectAction, deleteProjectAction, renameProjectAction } from "@/lib/actions";
import { formatDate } from "@/lib/format";

type Project = { id: string; name: string; files: number; model: string; createdAt: string };
type Open = { kind: "create" } | { kind: "rename" | "delete"; project: Project };

export function ProjectList({ projects }: { projects: Project[] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);
  const shown = projects.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <Toolbar>
        <Button size="lg" icon={Plus} onClick={() => setOpen({ kind: "create" })}>
          Project baru
        </Button>
        {projects.length > 0 && <SearchField label="Cari project" value={query} onChange={setQuery} />}
      </Toolbar>

      <Sheet title="Semua project">
        {projects.length === 0 ? (
          <EmptyState
            title="Buat project pertamamu"
            action={
              <Button icon={Plus} onClick={() => setOpen({ kind: "create" })}>
                Project baru
              </Button>
            }
          >
            Satu project adalah satu chatbot. Isi dengan file bisnismu, lalu pasang di website lewat satu endpoint.
          </EmptyState>
        ) : shown.length === 0 ? (
          <EmptyState title="Tidak ada yang cocok">Tidak ada project dengan nama &ldquo;{query}&rdquo;.</EmptyState>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama project</th>
                <th>Isi</th>
                <th>Dibuat</th>
                <th>Model</th>
                <th className="actions">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((project) => (
                <tr key={project.id}>
                  <td>
                    <Link href={`/projects/${project.id}/file`} className="flex items-center gap-7 after:absolute after:inset-0">
                      <Bot className="size-6 shrink-0 text-navy" strokeWidth={1.7} aria-hidden="true" />
                      <span className="min-w-0 wrap-anywhere">{project.name}</span>
                    </Link>
                  </td>
                  <td>{project.files} file</td>
                  <td>{formatDate(project.createdAt)}</td>
                  <td className="md:text-ink">{project.model}</td>
                  <td className="actions">
                    <Menu
                      label={`Aksi untuk ${project.name}`}
                      className="relative z-[1] inline-grid size-10 place-items-center rounded-lg text-muted transition-colors hover:bg-line hover:text-ink"
                      trigger={<Ellipsis className="size-5" aria-hidden="true" />}
                    >
                      <MenuButton icon={Pencil} onClick={() => setOpen({ kind: "rename", project })}>
                        Ubah nama
                      </MenuButton>
                      <MenuButton icon={Trash2} danger onClick={() => setOpen({ kind: "delete", project })}>
                        Hapus project
                      </MenuButton>
                    </Menu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Sheet>

      <Dialog
        open={open !== null}
        onClose={close}
        title={open?.kind === "delete" ? `Hapus ${open.project.name}?` : open?.kind === "rename" ? "Ubah nama project" : "Project baru"}
      >
        {open?.kind === "delete" ? (
          <DeleteForm project={open.project} onDone={close} />
        ) : (
          <NameForm project={open?.kind === "rename" ? open.project : undefined} onDone={close} />
        )}
      </Dialog>
    </>
  );
}

function NameForm({ project, onDone }: { project?: Project; onDone: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name"));
    start(async () => {
      const result = project ? await renameProjectAction(project.id, name) : await createProjectAction(name);
      if (!result.ok) return setError(result.message);
      onDone();
      if (!project) router.push(`/projects/${result.data}/file`);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <TextField
        label="Nama project"
        name="name"
        defaultValue={project?.name}
        required
        maxLength={80}
        autoFocus
        autoComplete="off"
        error={error}
        hint={project ? undefined : "Misalnya nama toko atau layananmu. Bisa diubah nanti."}
      />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>
          Batal
        </Button>
        <Button type="submit" pending={pending}>
          {project ? "Simpan nama" : "Buat project"}
        </Button>
      </div>
    </form>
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
