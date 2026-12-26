"use client";
import { useRouter } from "next/navigation";
import { type DragEvent, type ReactNode, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Button, IconButton } from "@/components/button";
import { Dialog } from "@/components/dialog";
import { IconTile } from "@/components/icon-tile";
import { Ellipsis, LoaderCircle, RotateCw, Trash2, Upload, X } from "@/components/icons";
import { Menu, MenuButton } from "@/components/menu";
import { Notice } from "@/components/notice";
import { EmptyState, SearchField, Sheet, SheetBody } from "@/components/sheet";
import { deleteDocumentAction, retryDocumentAction } from "@/lib/actions";
import type { FileRow } from "@/lib/documents";
import { FILE_KIND, FILE_STATUS } from "@/lib/file-look";
import { formatDate, formatSize } from "@/lib/format";

const ACCEPT = ".pdf,.docx,.txt,.md";
const MAX_BYTES = 20 * 1024 * 1024;
const PARALLEL_UPLOADS = 3;
const POLL_MS = 2000;

type Sending = { key: string; name: string; size: number };
type Problem = { key: string; name: string; message: string };

const asJson = (method: string, value: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(value),
});

const statusOf = (files: FileRow[]) => files.map((file) => file.id + file.status).join();

/** Lewat server kita sendiri. */
function uploadThroughServer(endpoint: string, file: File): Promise<Response> {
  const body = new FormData();
  body.append("file", file);
  return fetch(endpoint, { method: "POST", body });
}

/** Langsung ke penyimpanan: Vercel menolak permintaan di atas 4,5 MB. Mengembalikan langkah yang gagal, atau yang terakhir. */
async function uploadDirectly(endpoint: string, file: File): Promise<Response> {
  const begun = await fetch(`${endpoint}/uploads`, asJson("POST", { name: file.name, size: file.size }));
  if (!begun.ok) return begun;
  const { documentId, url } = (await begun.json()) as { documentId: string; url: string };
  const sent = await fetch(url, { method: "PUT", headers: { "content-type": "application/octet-stream" }, body: file });
  // Galat dari penyimpanan bukan untuk pengguna.
  if (!sent.ok) return new Response(null, { status: 502 });
  return fetch(`${endpoint}/uploads`, asJson("PUT", { documentId, name: file.name }));
}

type Props = { projectId: string; initial: FileRow[]; direct: boolean };

export function FileLibrary({ projectId, initial, direct }: Props) {
  const router = useRouter();
  const [files, setFiles] = useState(initial);
  const shownStatus = useRef(statusOf(initial));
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
    if (turn !== latest.current) return;
    setFiles(documents);
    // Halaman lain, misalnya Ringkasan, masih tersimpan di browser dengan daftar yang lama.
    if (statusOf(documents) !== shownStatus.current) router.refresh();
    shownStatus.current = statusOf(documents);
  }, [endpoint, router]);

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
      const response = await (direct ? uploadDirectly : uploadThroughServer)(endpoint, file);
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
    <div {...drop} className="page relative flex flex-col gap-6">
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

      <Sheet
        title="File"
        description="Bot hanya menjawab dari file di sini."
        actions={
          <>
            {files.length > 0 && <SearchField label="Cari file" value={query} onChange={setQuery} />}
            {(files.length > 0 || sending.length > 0) && uploadButton("lg")}
          </>
        }
      >
        <p role="status" className="sr-only">
          {working || sending.length ? "Sedang memproses file." : `${ready} file siap dipakai.`}
        </p>
        {problems.length > 0 && (
          <SheetBody className="space-y-2">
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
            Unggah FAQ, katalog, daftar harga, atau SOP. Format PDF, DOCX, TXT, atau MD, maksimal 20 MB
            per file. Bisa juga dengan menariknya ke halaman ini.
          </EmptyState>
        ) : shown.length === 0 && sending.length === 0 ? (
          <EmptyState title="Tidak ada yang cocok">Tidak ada file dengan nama &ldquo;{query}&rdquo;.</EmptyState>
        ) : (
          <table className="data-table tiled">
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
                    <FileName tile={<IconTile icon={Upload} tone="plain" />} name={item.name} />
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
                const [label, Icon, tone] = FILE_STATUS[file.status];
                return (
                  <tr key={file.id}>
                    <td>
                      <FileName tile={<IconTile icon={FILE_KIND[file.kind]} tone="plain" />} name={file.name} error={file.error} />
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
        <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-card border-2 border-dashed border-accent-deep bg-accent-soft/95">
          <p className="flex items-center gap-3 text-lg font-medium text-accent-deep">
            <Upload className="size-6" aria-hidden="true" /> Lepaskan untuk mengunggah
          </p>
        </div>
      )}
    </div>
  );
}

function FileName({ tile, name, error }: { tile: ReactNode; name: string; error?: string | null }) {
  return (
    <span className="flex items-center gap-3.5">
      {tile}
      <span className="min-w-0">
        <span className="block font-medium wrap-anywhere">{name}</span>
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
