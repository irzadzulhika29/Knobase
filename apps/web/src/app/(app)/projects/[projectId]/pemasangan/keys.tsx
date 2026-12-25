"use client";
import type { ApiKeyKind } from "@knobase/core/api-keys";
import { type FormEvent, useState, useTransition } from "react";
import { Button, IconButton } from "@/components/button";
import { CopyButton } from "@/components/copy";
import { Dialog } from "@/components/dialog";
import { TextField } from "@/components/field";
import { Plus, Trash2 } from "@/components/icons";
import { Notice } from "@/components/notice";
import { createKeyAction, revokeKeyAction } from "@/lib/actions";
import { formatDate, formatDateTime } from "@/lib/format";

export type KeyRow = { id: string; kind: ApiKeyKind; name: string; display: string; createdAt: string; lastUsedAt: string | null };

const TEXT = {
  pk: {
    create: "Buat key publik",
    placeholder: "Website utama",
    created: "Key siap dipakai. Ganti data-key di kode dengan key ini.",
  },
  sk: {
    create: "Buat key rahasia",
    placeholder: "Server produksi",
    created: "Simpan sekarang di tempat aman. Key ini tidak bisa ditampilkan lagi setelah jendela ini ditutup.",
  },
};

export function Keys({ projectId, kind, keys }: { projectId: string; kind: ApiKeyKind; keys: KeyRow[] }) {
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState<KeyRow>();
  const text = TEXT[kind];
  return (
    <>
      {keys.length > 0 && <KeyTable keys={keys} onRevoke={setRevoking} />}
      <div className={`px-5 md:px-6 ${keys.length ? "border-t border-line pt-4" : ""}`}>
        <Button variant={keys.length ? "secondary" : "primary"} size={keys.length ? "sm" : "md"} icon={Plus} onClick={() => setCreating(true)}>
          {text.create}
        </Button>
      </div>
      <Dialog open={creating} onClose={() => setCreating(false)} title={text.create}>
        <CreateKey projectId={projectId} kind={kind} onDone={() => setCreating(false)} />
      </Dialog>
      <Dialog open={Boolean(revoking)} onClose={() => setRevoking(undefined)} title={`Cabut key ${revoking?.name ?? ""}?`}>
        {revoking && <RevokeKey projectId={projectId} row={revoking} onDone={() => setRevoking(undefined)} />}
      </Dialog>
    </>
  );
}

function KeyTable({ keys, onRevoke }: { keys: KeyRow[]; onRevoke: (key: KeyRow) => void }) {
  return (
    <table className="data-table">
      <thead>
        <tr>
          <th>Nama</th>
          <th>Dibuat</th>
          <th>Terakhir dipakai</th>
          <th className="actions">
            <span className="sr-only">Aksi</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {keys.map((key) => (
          <tr key={key.id}>
            <td>
              <span className="block wrap-anywhere">{key.name}</span>
              <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <code className="font-mono text-[13px] wrap-anywhere text-muted">{key.display}</code>
                {key.kind === "pk" && <CopyButton text={key.display} label="Salin key" />}
              </span>
            </td>
            <td className="whitespace-nowrap">
              <span className="md:hidden">Dibuat </span>
              {formatDate(key.createdAt)}
            </td>
            <td>
              {key.lastUsedAt && <span className="md:hidden">Terakhir dipakai </span>}
              {key.lastUsedAt ? formatDateTime(key.lastUsedAt) : "Belum pernah dipakai"}
            </td>
            <td className="actions">
              <IconButton icon={Trash2} label={`Cabut key ${key.name}`} onClick={() => onRevoke(key)} className="inline-grid" />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CreateKey({ projectId, kind, onDone }: { projectId: string; kind: ApiKeyKind; onDone: () => void }) {
  const [created, setCreated] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name"));
    setError(undefined);
    start(async () => {
      const result = await createKeyAction(projectId, kind, name);
      if (result.ok) setCreated(result.data);
      else setError(result.message);
    });
  }

  if (created) {
    return (
      <div className="space-y-5">
        <Notice kind={kind === "sk" ? "warning" : "success"}>{TEXT[kind].created}</Notice>
        <div className="flex flex-wrap items-center gap-3">
          <code className="font-mono text-[13px] wrap-anywhere">{created}</code>
          <CopyButton text={created} label="Salin key" />
        </div>
        <div className="flex justify-end">
          <Button onClick={onDone}>Selesai</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <TextField
        label="Nama key"
        name="name"
        required
        maxLength={60}
        autoFocus
        autoComplete="off"
        placeholder={TEXT[kind].placeholder}
        hint="Hanya untuk kamu, supaya mudah dibedakan."
        error={error}
      />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>
          Batal
        </Button>
        <Button type="submit" pending={pending}>
          Buat key
        </Button>
      </div>
    </form>
  );
}

function RevokeKey({ projectId, row, onDone }: { projectId: string; row: KeyRow; onDone: () => void }) {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <div className="space-y-5">
      <p className="text-sm text-soft">
        {row.kind === "pk" ? "Widget yang memakai key ini langsung berhenti berfungsi." : "Server yang memakai key ini langsung ditolak."} Key yang
        dicabut tidak bisa diaktifkan lagi.
      </p>
      {error && <Notice kind="error">{error}</Notice>}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>
          Batal
        </Button>
        <Button
          variant="danger"
          pending={pending}
          onClick={() =>
            start(async () => {
              const result = await revokeKeyAction(projectId, row.id);
              if (result.ok) onDone();
              else setError(result.message);
            })
          }
        >
          Cabut key
        </Button>
      </div>
    </div>
  );
}
