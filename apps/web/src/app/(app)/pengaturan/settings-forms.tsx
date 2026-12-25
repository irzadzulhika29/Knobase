"use client";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/button";
import { TextField } from "@/components/field";
import { Notice } from "@/components/notice";
import { authClient, authMessage } from "@/lib/auth-client";

type Status = { kind: "error" | "success"; text: string };

export function WorkspaceForm({ workspaceId, name }: { workspaceId: string; name: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>();
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("name")).trim();
    if (!value) return setStatus({ kind: "error", text: "Nama workspace wajib diisi." });
    setPending(true);
    const { error } = await authClient.organization.update({ organizationId: workspaceId, data: { name: value } });
    setPending(false);
    setStatus(error ? { kind: "error", text: authMessage(error) } : { kind: "success", text: "Nama workspace tersimpan." });
    if (!error) router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h2 className="font-display text-lg font-bold">Workspace</h2>
      <TextField label="Nama workspace" name="name" defaultValue={name} required maxLength={80} autoComplete="organization" />
      {status && <Notice kind={status.kind}>{status.text}</Notice>}
      <Button type="submit" pending={pending}>
        Simpan nama
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [status, setStatus] = useState<Status>();
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    const { error } = await authClient.changePassword({
      currentPassword: String(data.get("current")),
      newPassword: String(data.get("next")),
      revokeOtherSessions: true,
    });
    setPending(false);
    if (error) return setStatus({ kind: "error", text: authMessage(error) });
    form.reset();
    setStatus({ kind: "success", text: "Kata sandi diganti. Perangkat lain sudah dikeluarkan." });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h2 className="font-display text-lg font-bold">Kata sandi</h2>
      <TextField label="Kata sandi saat ini" name="current" type="password" required autoComplete="current-password" />
      <TextField
        label="Kata sandi baru"
        name="next"
        type="password"
        required
        minLength={10}
        maxLength={128}
        autoComplete="new-password"
        hint="Minimal 10 karakter."
      />
      {status && <Notice kind={status.kind}>{status.text}</Notice>}
      <Button type="submit" pending={pending}>
        Ganti kata sandi
      </Button>
    </form>
  );
}
