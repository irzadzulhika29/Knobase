"use client";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { TextField } from "@/components/field";
import { Plus } from "@/components/icons";
import { createProjectAction, renameProjectAction } from "@/lib/actions";

export function NewProjectButton({ size = "lg" }: { size?: "lg" | "md" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size={size} icon={Plus} onClick={() => setOpen(true)}>
        Project baru
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Project baru">
        <NameForm onDone={() => setOpen(false)} />
      </Dialog>
    </>
  );
}

export function NameForm({ project, onDone }: { project?: { id: string; name: string }; onDone: () => void }) {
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
