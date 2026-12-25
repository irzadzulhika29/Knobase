import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/card";
import { CodeBlock, CopyButton } from "@/components/copy";
import { Bot } from "@/components/icons";
import { Tabs } from "@/components/tabs";
import {
  agentPrompt,
  codeSamples,
  endpointOf,
  ERROR_SAMPLE,
  ERRORS,
  followUpSample,
  LIMITS,
  REQUEST_FIELDS,
  RESPONSE_FIELDS,
  RESPONSE_SAMPLE,
  type Row,
  SECRET_ENV,
  STREAM_EVENTS,
  STREAM_SAMPLE,
} from "@/lib/api-docs";
import { type KeyRow, Keys } from "./keys";

const CONTENTS = [
  ["key", "Endpoint dan key"],
  ["kirim", "Kirim pertanyaan"],
  ["balasan", "Baca balasannya"],
  ["lanjutan", "Lanjutkan percakapan"],
  ["streaming", "Jawaban mengalir"],
  ["galat", "Galat dan batas"],
] as const;

export function ApiPath({ projectId, apiUrl, keys }: { projectId: string; apiUrl: string; keys: KeyRow[] }) {
  const endpoint = endpointOf(apiUrl, projectId);
  const prompt = agentPrompt(endpoint);
  return (
    <>
      <Card className="p-5 md:p-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-deep">
            <Bot className="size-6" />
          </span>
          <div className="min-w-0 flex-1 basis-72">
            <h2 className="font-display text-lg font-bold">Serahkan ke AI agent</h2>
            <p className="max-w-[65ch] text-sm text-muted">
              Salin perintah ini, lalu tempel di Claude Code, Cursor, Codex, atau agent lain yang membuka kode aplikasimu. Isinya endpoint, format data, dan
              cara menangani galat.
            </p>
          </div>
          <CopyButton text={prompt} label="Salin perintah" variant="primary" size="lg" />
        </div>
        <p className="mt-4 text-sm text-soft">
          Key rahasia tidak ikut tertulis. Isi sendiri di server lewat variabel <code className="font-mono text-[13px]">{SECRET_ENV}</code>.
        </p>
        <details className="mt-3">
          <summary className="w-fit cursor-pointer rounded-lg py-1 text-sm font-semibold text-accent-deep">Lihat isi perintah</summary>
          <pre
            tabIndex={0}
            aria-label="Perintah untuk AI agent"
            className="mt-3 max-h-96 overflow-auto rounded-xl bg-wash px-4 py-3.5 font-mono text-[13px] leading-relaxed whitespace-pre-wrap ring-1 ring-line ring-inset wrap-anywhere"
          >
            {prompt}
          </pre>
        </details>
      </Card>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_220px]">
        <Card className="overflow-clip pb-3">
          <Section id="key" title="Endpoint dan key" text="Satu project punya satu endpoint. Key rahasia membuktikan bahwa permintaan datang dari servermu." wide>
            <div className="px-5 md:px-6">
              <CodeBlock label="Endpoint, metode POST" code={endpoint} copyLabel="Salin endpoint" />
              <p className="mt-4 mb-4 max-w-[65ch] text-sm text-soft">
                Simpan key rahasia di server sebagai <code className="font-mono text-[13px]">{SECRET_ENV}</code>. Jangan menaruhnya di browser atau aplikasi HP.
              </p>
            </div>
            <Keys projectId={projectId} kind="sk" keys={keys} />
          </Section>
          <Section id="kirim" title="Kirim pertanyaan" text="Kirim JSON dengan key di header Authorization.">
            <Tabs label="Bahasa contoh kode" tabs={codeSamples(endpoint).map(({ name, code }) => ({ name, content: <CodeBlock label={`Contoh ${name}`} code={code} /> }))} />
            <Rows rows={REQUEST_FIELDS} />
          </Section>
          <Section id="balasan" title="Baca balasannya" text="Dengan stream bernilai false, jawabannya datang sekali jadi.">
            <CodeBlock label="Contoh balasan" code={RESPONSE_SAMPLE} />
            <Rows rows={RESPONSE_FIELDS} />
          </Section>
          <Section
            id="lanjutan"
            title="Lanjutkan percakapan"
            text="Kirim conversationId dari balasan sebelumnya. Bot lalu paham pertanyaan pendek seperti di bawah ini. Simpan ID-nya per pengguna atau per sesi."
          >
            <CodeBlock label="Isi permintaan lanjutan" code={followUpSample} />
          </Section>
          <Section
            id="streaming"
            title="Jawaban mengalir"
            text="Hapus stream atau isi true untuk menerima server-sent events, supaya teksnya bisa ditampilkan sambil ditulis."
          >
            <CodeBlock label="Contoh aliran" code={STREAM_SAMPLE} />
            <Rows rows={STREAM_EVENTS} />
          </Section>
          <Section id="galat" title="Galat dan batas" text="Semua galat memakai bentuk yang sama. Pakai code untuk logika, message untuk ditampilkan.">
            <CodeBlock label="Contoh galat" code={ERROR_SAMPLE} />
            <Rows rows={ERRORS} />
            <p className="mt-4 max-w-[65ch] text-sm text-soft">{LIMITS}</p>
            <div className="mt-5 rounded-xl bg-wash p-4">
              <h3 className="font-medium">Mau memanggil langsung dari browser?</h3>
              <p className="mt-1 max-w-[65ch] text-sm text-muted">
                Pakai key publik dari jalur Widget siap pakai. Format datanya sama, tetapi hanya berlaku di domain yang kamu daftarkan.
              </p>
              <ButtonLink href={`/projects/${projectId}/pemasangan`} variant="secondary" size="sm" className="mt-3">
                Atur domain dan key publik
              </ButtonLink>
            </div>
          </Section>
        </Card>

        <nav aria-label="Isi dokumentasi" className="hidden xl:sticky xl:top-28 xl:block">
          <p className="px-3 pb-2 text-sm font-semibold">Isi dokumentasi</p>
          <ul>
            {CONTENTS.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="flex min-h-9 items-center rounded-lg px-3 text-sm text-soft hover:bg-surface hover:text-ink">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}

type SectionProps = { id: (typeof CONTENTS)[number][0]; title: string; text: string; wide?: boolean; children: ReactNode };

const Section = ({ id, title, text, wide = false, children }: SectionProps) => (
  <section id={id} className="scroll-mt-28 border-t border-line py-6 first:border-0">
    <div className="px-5 md:px-6">
      <h2 className="font-display text-lg font-bold">{title}</h2>
      <p className="mt-1 max-w-[65ch] text-sm text-muted">{text}</p>
    </div>
    <div className={`mt-4 ${wide ? "" : "px-5 md:px-6"}`}>{children}</div>
  </section>
);

const Rows = ({ rows }: { rows: Row[] }) => (
  <dl className="mt-4 divide-y divide-line border-y border-line">
    {rows.map(({ name, note, text }) => (
      <div key={`${name} ${note}`} className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <dt>
          <code className="font-mono text-[13px] font-semibold wrap-anywhere">{name}</code>
          {note && <span className="block text-[13px] text-muted wrap-anywhere">{note}</span>}
        </dt>
        <dd className="text-sm text-soft">{text}</dd>
      </div>
    ))}
  </dl>
);
