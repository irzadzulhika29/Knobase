"use client";
import type { ApiKeyKind } from "@knobase/core/api-keys";
import { type FormEvent, type ReactNode, useState, useTransition } from "react";
import { Button, IconButton } from "@/components/button";
import { CopyButton } from "@/components/copy";
import { Dialog } from "@/components/dialog";
import { controlClass, TextField } from "@/components/field";
import { Plus, Trash2, X } from "@/components/icons";
import { Notice } from "@/components/notice";
import { Sheet } from "@/components/sheet";
import { createKeyAction, revokeKeyAction, saveAccentAction, saveOriginsAction } from "@/lib/actions";
import { formatDate, formatDateTime } from "@/lib/format";
import { Snippets } from "./snippets";

export type KeyRow = { id: string; kind: ApiKeyKind; name: string; display: string; createdAt: string; lastUsedAt: string | null };
type Props = { projectId: string; apiUrl: string; accentColor: string; origins: string[]; keys: KeyRow[] };

export function InstallView({ projectId, apiUrl, accentColor, origins, keys }: Props) {
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState<KeyRow>();
  const publicKey = keys.find((key) => key.kind === "pk")?.display;

  return (
    <>
      <Sheet
        title="API & Pemasangan"
        description="Daftarkan domain, buat key, lalu tempel kodenya. Semua channel memakai endpoint yang sama."
        actions={
          <Button size="lg" icon={Plus} onClick={() => setCreating(true)}>
            Buat key
          </Button>
        }
      >
        <Section title="Domain yang diizinkan" description="Key publik hanya berlaku di domain ini, jadi key yang tersalin orang lain tidak bisa dipakai di website mereka.">
          <Origins projectId={projectId} origins={origins} />
        </Section>
        <Section title="API key" wide>
          {keys.length === 0 ? (
            <p className="px-5 text-sm text-muted md:px-6">
              Belum ada key. Untuk website, buat key publik. Untuk server sendiri, buat key rahasia.
            </p>
          ) : (
            <KeyTable keys={keys} onRevoke={setRevoking} />
          )}
        </Section>
        <Section title="Kode pemasangan">
          <Snippets projectId={projectId} apiUrl={apiUrl} publicKey={publicKey} hasOrigin={origins.length > 0} />
        </Section>
        <Section title="Warna widget" description="Dipakai untuk tombol dan kepala chat. Warna teks di atasnya dipilih otomatis supaya tetap terbaca.">
          <AccentForm projectId={projectId} saved={accentColor} />
        </Section>
      </Sheet>

      <Dialog open={creating} onClose={() => setCreating(false)} title="Buat key">
        <CreateKey projectId={projectId} suggested={publicKey ? "sk" : "pk"} onDone={() => setCreating(false)} />
      </Dialog>
      <Dialog open={Boolean(revoking)} onClose={() => setRevoking(undefined)} title={`Cabut key ${revoking?.name ?? ""}?`}>
        {revoking && <RevokeKey projectId={projectId} row={revoking} onDone={() => setRevoking(undefined)} />}
      </Dialog>
    </>
  );
}

function Section({ title, description, wide = false, children }: { title: string; description?: string; wide?: boolean; children: ReactNode }) {
  return (
    <section className="border-t border-line py-6 first:border-0">
      <div className="px-5 md:px-6">
        <h2 className="font-display text-lg font-bold">{title}</h2>
        {description && <p className="mt-1 max-w-[65ch] text-sm text-muted">{description}</p>}
      </div>
      <div className={`mt-4 ${wide ? "" : "max-w-3xl px-5 md:px-6"}`}>{children}</div>
    </section>
  );
}

function Origins({ projectId, origins }: { projectId: string; origins: string[] }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function save(next: string[], onSaved?: () => void) {
    setError(undefined);
    start(async () => {
      const result = await saveOriginsAction(projectId, next);
      if (!result.ok) return setError(result.message);
      onSaved?.();
    });
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (value.trim()) save([...origins, value], () => setValue(""));
  }

  return (
    <div className="max-w-xl">
      {origins.length > 0 && (
        <ul className="mb-3 divide-y divide-line border-y border-line">
          {origins.map((origin) => (
            <li key={origin} className="flex items-center justify-between gap-3 py-1">
              <span className="min-w-0 wrap-anywhere">{origin}</span>
              <IconButton
                icon={X}
                label={`Hapus ${origin}`}
                disabled={pending}
                onClick={() => save(origins.filter((other) => other !== origin))}
              />
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit}>
        <TextField
          label="Tambah domain"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="https://tokosaya.com"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          error={error}
          hint="www.tokosaya.com dan tokosaya.com dihitung sebagai dua domain."
        />
        <Button type="submit" variant="secondary" size="sm" pending={pending} disabled={!value.trim()} className="mt-3">
          Tambah domain
        </Button>
      </form>
    </div>
  );
}

function KeyTable({ keys, onRevoke }: { keys: KeyRow[]; onRevoke: (key: KeyRow) => void }) {
  return (
    <table className="data-table">
      <thead>
        <tr>
          <th>Nama</th>
          <th>Jenis</th>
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
            <td className="whitespace-nowrap">{key.kind === "pk" ? "Publik" : "Rahasia"}</td>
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

const KINDS: { value: ApiKeyKind; title: string; text: string }[] = [
  { value: "pk", title: "Publik, untuk website", text: "Boleh terlihat di kode halaman. Hanya berlaku di domain yang kamu daftarkan." },
  { value: "sk", title: "Rahasia, untuk server", text: "Untuk aplikasi atau backend sendiri. Jangan pernah menaruhnya di browser." },
];

function CreateKey({ projectId, suggested, onDone }: { projectId: string; suggested: ApiKeyKind; onDone: () => void }) {
  const [kind, setKind] = useState(suggested);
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
        <Notice kind={kind === "sk" ? "warning" : "success"}>
          {kind === "sk"
            ? "Simpan sekarang di tempat aman. Key ini tidak bisa ditampilkan lagi setelah jendela ini ditutup."
            : "Key siap dipakai dan sudah masuk ke kode pemasangan."}
        </Notice>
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
      <fieldset>
        <legend className="mb-1 text-sm font-medium">Jenis key</legend>
        <div className="divide-y divide-line">
          {KINDS.map((option) => (
            <label key={option.value} className="flex cursor-pointer gap-3 py-3">
              <input
                type="radio"
                name="kind"
                checked={kind === option.value}
                onChange={() => setKind(option.value)}
                className="mt-0.5 size-[18px] shrink-0 accent-accent-deep"
              />
              <span>
                <span className="font-medium">{option.title}</span>
                <span className="block text-[13px] text-muted">{option.text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <TextField
        label="Nama key"
        name="name"
        required
        maxLength={60}
        autoFocus
        autoComplete="off"
        placeholder={kind === "pk" ? "Website utama" : "Server produksi"}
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

function AccentForm({ projectId, saved }: { projectId: string; saved: string }) {
  const [color, setColor] = useState(saved);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const valid = /^#[0-9a-f]{6}$/i.test(color);

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    start(async () => {
      const result = await saveAccentAction(projectId, color);
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="color"
          aria-label="Pilih warna"
          value={valid ? color : saved}
          onChange={(event) => setColor(event.target.value)}
          className="h-11 w-14 cursor-pointer rounded-lg bg-surface p-1 ring-1 ring-field ring-inset"
        />
        <input
          aria-label="Kode warna"
          value={color}
          onChange={(event) => setColor(event.target.value.trim())}
          aria-invalid={!valid || undefined}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          className={`${controlClass} h-11 max-w-32 font-mono`}
        />
        <Button type="submit" variant="secondary" pending={pending} disabled={!valid || color.toLowerCase() === saved.toLowerCase()}>
          Simpan warna
        </Button>
      </div>
      {!valid && <p className="text-[13px] text-danger">Tulis kode warna seperti #56E16C.</p>}
      {error && <Notice kind="error">{error}</Notice>}
    </form>
  );
}
