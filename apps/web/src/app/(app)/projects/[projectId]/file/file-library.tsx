"use client";
import {
  CircleAlert,
  CircleCheck,
  Clock,
  Ellipsis,
  FileText,
  FileType,
  Files,
  LoaderCircle,
  type LucideIcon,
  RotateCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { type DragEvent, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Button, IconButton } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { Menu, MenuButton } from "@/components/menu";
import { Notice } from "@/components/notice";
import { EmptyState, SearchField, Sheet, SheetBody, Toolbar } from "@/components/sheet";
import { deleteDocumentAction, retryDocumentAction } from "@/lib/actions";
import type { FileRow } from "@/lib/documents";
import { formatDate, formatSize } from "@/lib/format";

const ACCEPT = ".pdf,.docx,.txt,.md";
const MAX_BYTES = 20 * 1024 * 1024;
const PARALLEL_UPLOADS = 3;
const POLL_MS = 2000;

const KIND: Record<FileRow["kind"], [LucideIcon, string]> = {
  pdf: [FileText, "text-navy"],
  docx: [Files, "text-teal"],
  txt: [FileType, "text-navy"],
  md: [FileType, "text-teal"],
};
const STATUS: Record<FileRow["status"], [label: string, icon: LucideIcon, className: string]> = {
  queued: ["Menunggu", Clock, "text-muted"],
  processing: ["Diproses", LoaderCircle, "text-accent-deep [&>svg]:animate-spin"],
  ready: ["Siap", CircleCheck, "text-ok"],
  failed: ["Gagal", CircleAlert, "text-danger"],
};

type Sending = { key: string; name: string; size: number };
type Problem = { key: string; name: string; message: string };

export function FileLibrary({ projectId, initial }: { projectId: string; initial: FileRow[] }) {
  const [files, setFiles] = useState(initial);
  const [sending, setSending] = useState<Sending[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [query, setQuery] = useState("");
  const [removing, setRemoving] = useState<FileRow | null>(null);
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const latest = useRef(0);
  const endpoint = `/api/projects/${projectId}/documents`;

  const report = useCallback((name: string, message: string) => {
    setProblems((list) => [...list, { key: crypto.randomUUID(), name, message }]);
  }, []);

  const reload = useCallback(async () => {
    const turn = ++latest.current;
    const response = await fetch(endpoint).catch(() => null);
    if (!response?.ok) return;
    const { documents } = (await response.json()) as { documents: FileRow[] };
    // Balasan lama yang datang terlambat tidak boleh menimpa yang lebih baru.
    if (turn === latest.current) setFiles(documents);
  }, [endpoint]);

  const working = files.some((file) => file.status === "queued" || file.status === "processing");
  useEffect(() => {
    if (!working) return;
    const timer = setInterval(() => document.visibilityState === "visible" && void reload(), POLL_MS);
    return () => clearInterval(timer);
  }, [working, reload]);

  async function send(file: File) {
    if (file.size > MAX_BYTES) return report(file.name, "Ukuran file maksimal 20 MB.");
    const key = crypto.randomUUID();
    setSending((list) => [...list, { key, name: file.name, size: file.size }]);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(endpoint, { method: "POST", body });
      if (!response.ok) {
        const reply = (await response.json().catch(() => null)) as { error?: { message: string } } | null;
        report(file.name, reply?.error?.message ?? "Gagal diunggah. Coba lagi.");
      }
      await reload();
    } catch {
      report(file.name, "Koneksi terputus saat mengunggah. Coba lagi.");
    } finally {
      setSending((list) => list.filter((item) => item.key !== key));
    }
  }

  async function sendAll(list: Iterable<File>) {
    const waiting = [...list];
    const lane = async () => {
      for (let next = waiting.shift(); next; next = waiting.shift()) await send(next);
    };
    await Promise.all(Array.from({ length: PARALLEL_UPLOADS }, lane));
  }

  const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes("Files");
  const drop = {
    onDragEnter: (event: DragEvent) => {
      if (!hasFiles(event)) return;
      dragDepth.current++;
      setDragging(true);
    },
    onDragLeave: (event: DragEvent) => {
      if (hasFiles(event) && --dragDepth.current === 0) setDragging(false);
    },
    onDragOver: (event: DragEvent) => hasFiles(event) && event.preventDefault(),
    onDrop: (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current = 0;
      setDragging(false);
      void sendAll(event.dataTransfer.files);
    },
  };

  const shown = files.filter((file) => file.name.toLowerCase().includes(query.trim().toLowerCase()));
  const ready = files.filter((file) => file.status === "ready").length;
  const uploadButton = (size: "lg" | "md") => (
    <Button size={size} icon={Upload} onClick={() => picker.current?.click()}>
      Unggah
    </Button>
  );

  return (
    <div {...drop} className="relative flex grow flex-col">
      <Toolbar>
        {uploadButton("lg")}
        {files.length > 0 && <SearchField label="Cari file" value={query} onChange={setQuery} />}
      </Toolbar>
      <input
        ref={picker}
        type="file"
        multiple
        accept={ACCEPT}
        hidden
        onChange={(event) => {
          // FileList ikut kosong saat nilainya direset, jadi disalin lebih dulu.
          const picked = [...(event.target.files ?? [])];
          event.target.value = "";
          void sendAll(picked);
        }}
      />

      <Sheet title="Semua file">
        <p role="status" className="sr-only">
          {working || sending.length ? "Sedang memproses file." : `${ready} file siap dipakai.`}
        </p>
        {problems.length > 0 && (
          <SheetBody className="space-y-2 pb-6">
            {problems.map((problem) => (
              <div key={problem.key} className="flex items-start gap-1">
                <Notice kind="error" className="grow">
                  <span className="font-medium">{problem.name}</span>: {problem.message}
                </Notice>
                <IconButton
                  icon={X}
                  label={`Tutup pesan ${problem.name}`}
                  className="mt-0.5"
                  onClick={() => setProblems((list) => list.filter((item) => item !== problem))}
                />
              </div>
            ))}
          </SheetBody>
        )}

        {files.length === 0 && sending.length === 0 ? (
          <EmptyState title="Belum ada file" action={uploadButton("md")}>
            Unggah FAQ, katalog, daftar harga, atau SOP. Bot hanya menjawab dari file di sini. Format PDF, DOCX, TXT, atau MD, maksimal 20 MB
            per file. Bisa juga dengan menariknya ke halaman ini.
          </EmptyState>
        ) : shown.length === 0 && sending.length === 0 ? (
          <EmptyState title="Tidak ada yang cocok">Tidak ada file dengan nama &ldquo;{query}&rdquo;.</EmptyState>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama file</th>
                <th>Status</th>
                <th>Tanggal</th>
                <th>Ukuran</th>
                <th className="actions">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sending.map((item) => (
                <tr key={item.key}>
                  <td>
                    <FileName icon={Upload} tone="text-muted" name={item.name} />
                  </td>
                  <td>
                    <span className="flex items-center gap-2 text-accent-deep">
                      <LoaderCircle className="size-[18px] animate-spin" aria-hidden="true" /> Mengunggah
                    </span>
                  </td>
                  <td className="max-md:hidden" />
                  <td className="md:text-ink">{formatSize(item.size)}</td>
                  <td className="actions" />
                </tr>
              ))}
              {shown.map((file) => {
                const [label, Icon, tone] = STATUS[file.status];
                return (
                  <tr key={file.id}>
                    <td>
                      <FileName icon={KIND[file.kind][0]} tone={KIND[file.kind][1]} name={file.name} error={file.error} />
                    </td>
                    <td>
                      <span className={`flex items-center gap-2 ${tone}`}>
                        <Icon className="size-[18px]" aria-hidden="true" /> {label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">{formatDate(file.createdAt)}</td>
                    <td className="whitespace-nowrap md:text-ink">{formatSize(file.size)}</td>
                    <td className="actions">
                      <Menu
                        label={`Aksi untuk ${file.name}`}
                        className="inline-grid size-10 place-items-center rounded-lg text-muted transition-colors hover:bg-line hover:text-ink"
                        trigger={<Ellipsis className="size-5" aria-hidden="true" />}
                      >
                        {file.status === "failed" && (
                          <MenuButton
                            icon={RotateCw}
                            onClick={async () => {
                              const result = await retryDocumentAction(projectId, file.id);
                              if (!result.ok) report(file.name, result.message);
                              await reload();
                            }}
                          >
                            Coba lagi
                          </MenuButton>
                        )}
                        <MenuButton icon={Trash2} danger onClick={() => setRemoving(file)}>
                          Hapus file
                        </MenuButton>
                      </Menu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Sheet>

      <Dialog open={removing !== null} onClose={() => setRemoving(null)} title={`Hapus ${removing?.name}?`}>
        {removing && (
          <DeleteFile
            projectId={projectId}
            file={removing}
            onDone={() => {
              setRemoving(null);
              void reload();
            }}
            onCancel={() => setRemoving(null)}
          />
        )}
      </Dialog>

      {dragging && (
        <div className="pointer-events-none absolute inset-3 z-20 grid place-items-center rounded-2xl border-2 border-dashed border-accent-deep bg-accent-soft/95">
          <p className="flex items-center gap-3 text-lg font-medium text-accent-deep">
            <Upload className="size-6" aria-hidden="true" /> Lepaskan untuk mengunggah
          </p>
        </div>
      )}
    </div>
  );
}

function FileName({ icon: Icon, tone, name, error }: { icon: LucideIcon; tone: string; name: string; error?: string | null }) {
  return (
    <span className="flex items-center gap-4 md:gap-7">
      <Icon className={`size-6 shrink-0 ${tone}`} strokeWidth={1.7} aria-hidden="true" />
      <span className="min-w-0">
        <span className="block wrap-anywhere">{name}</span>
        {error && <span className="block text-[13px] text-danger">{error}</span>}
      </span>
    </span>
  );
}

type DeleteProps = { projectId: string; file: FileRow; onDone: () => void; onCancel: () => void };

function DeleteFile({ projectId, file, onDone, onCancel }: DeleteProps) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="space-y-5">
      <p className="text-sm text-soft">Bot langsung berhenti memakai isi file ini. File yang dihapus tidak bisa dikembalikan.</p>
      {error && <Notice kind="error">{error}</Notice>}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Batal
        </Button>
        <Button
          variant="danger"
          pending={pending}
          onClick={() =>
            start(async () => {
              const result = await deleteDocumentAction(projectId, file.id);
              if (result.ok) onDone();
              else setError(result.message);
            })
          }
        >
          Hapus file
        </Button>
      </div>
    </div>
  );
}
