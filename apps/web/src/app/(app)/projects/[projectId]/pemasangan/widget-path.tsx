"use client";
import { type FormEvent, type ReactNode, useState, useTransition } from "react";
import { Button, IconButton } from "@/components/button";
import { Card } from "@/components/card";
import { CodeBlock } from "@/components/copy";
import { controlClass, TextField } from "@/components/field";
import { CircleCheck, Code, X } from "@/components/icons";
import { Notice } from "@/components/notice";
import { Tabs } from "@/components/tabs";
import { createKeyAction, saveAccentAction, saveOriginsAction } from "@/lib/actions";
import { widgetSamples } from "@/lib/api-docs";
import { type KeyRow, Keys } from "./keys";
import { type PreviewBot, WidgetPreview } from "./widget-preview";

type Props = { projectId: string; apiUrl: string; accentColor: string; origins: string[]; keys: KeyRow[]; bot: PreviewBot };

export function WidgetPath({ projectId, apiUrl, accentColor, origins, keys, bot }: Props) {
  const [color, setColor] = useState(accentColor);
  const valid = /^#[0-9a-f]{6}$/i.test(color);
  const publicKey = keys[0]?.display;
  const installed = origins.length > 0 && keys.some((key) => key.lastUsedAt);

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
      <Card className="overflow-clip pb-6">
        <Step number={1} title="Daftarkan domain websitemu" text="Chat hanya muncul di domain ini, jadi kode yang disalin orang lain tidak bisa dipakai di website mereka.">
          <Origins projectId={projectId} origins={origins} />
        </Step>
        <Step number={2} title="Salin kodenya" text="Satu kode untuk semua halaman. Isi file dan persona yang kamu ubah nanti langsung terpakai tanpa memasang ulang.">
          {publicKey ? (
            <div className="space-y-4">
              {origins.length === 0 && <Notice kind="warning">Daftarkan domain websitemu dulu. Tanpa itu, chat tidak akan muncul.</Notice>}
              <Tabs
                label="Cara memasang"
                tabs={widgetSamples(apiUrl, projectId, publicKey).map(({ name, text, label, code }) => ({
                  name,
                  content: (
                    <>
                      <p className="max-w-[65ch] text-sm text-soft">{text}</p>
                      <CodeBlock label={label} code={code} />
                    </>
                  ),
                }))}
              />
            </div>
          ) : (
            <FirstKey projectId={projectId} />
          )}
        </Step>
        <Step number={3} title="Buka websitemu" text="Ikon chat muncul di kanan bawah. Kalau tidak muncul, pastikan alamat websitemu sama persis dengan domain di langkah 1.">
          {installed && (
            <p className="flex items-center gap-2 text-sm font-medium text-ok">
              <CircleCheck className="size-[18px]" aria-hidden="true" /> Widget sudah terpasang
            </p>
          )}
        </Step>
        {publicKey && (
          <details className="mt-2 border-t border-line pt-3">
            <summary className="mx-5 w-fit cursor-pointer rounded-lg py-2 text-sm font-semibold text-accent-deep md:mx-6">Kelola key publik</summary>
            <p className="mb-3 max-w-[65ch] px-5 text-sm text-muted md:px-6">
              Key ini boleh terlihat di kode halaman. Cabut bila ingin mematikan chat di website yang memakainya.
            </p>
            <Keys projectId={projectId} kind="pk" keys={keys} />
          </details>
        )}
      </Card>

      <Card className="p-5 md:p-6 xl:sticky xl:top-28">
        <h2 className="mb-4 font-display text-lg font-bold">Pratinjau</h2>
        <WidgetPreview color={valid ? color : accentColor} bot={bot} />
        <AccentForm projectId={projectId} saved={accentColor} color={color} valid={valid} onChange={setColor} />
      </Card>
    </div>
  );
}

function Step({ number, title, text, children }: { number: number; title: string; text: string; children?: ReactNode }) {
  return (
    <section className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-t border-line px-5 py-6 first:border-0 md:gap-x-4 md:px-6">
      <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-accent-soft text-sm font-semibold text-accent-deep tabular-nums">
        {number}
      </span>
      <div>
        <h2 className="font-display text-lg leading-8 font-bold">{title}</h2>
        <p className="max-w-[65ch] text-sm text-muted">{text}</p>
      </div>
      {children && <div className="col-span-2 mt-4 sm:col-span-1 sm:col-start-2">{children}</div>}
    </section>
  );
}

/** Key pertama dibuat sekali klik; namanya baru penting kalau websitenya lebih dari satu. */
function FirstKey({ projectId }: { projectId: string }) {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3">
      <Button
        icon={Code}
        pending={pending}
        onClick={() =>
          start(async () => {
            const result = await createKeyAction(projectId, "pk", "Website utama");
            setError(result.ok ? undefined : result.message);
          })
        }
      >
        Buat kode pemasangan
      </Button>
      {error && <Notice kind="error">{error}</Notice>}
    </div>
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

type AccentProps = { projectId: string; saved: string; color: string; valid: boolean; onChange: (color: string) => void };

function AccentForm({ projectId, saved, color, valid, onChange }: AccentProps) {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    start(async () => {
      const result = await saveAccentAction(projectId, color);
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <form onSubmit={submit} className="mt-5 space-y-3">
      <h3 className="text-sm font-medium">Warna widget</h3>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="color"
          aria-label="Pilih warna"
          value={valid ? color : saved}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-14 cursor-pointer rounded-lg bg-surface p-1 ring-1 ring-field ring-inset"
        />
        <input
          aria-label="Kode warna"
          value={color}
          onChange={(event) => onChange(event.target.value.trim())}
          aria-invalid={!valid || undefined}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          className={`${controlClass} h-11 max-w-28 font-mono`}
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
