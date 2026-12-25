"use client";
import { type KeyboardEvent, useId, useRef, useState } from "react";
import { CodeBlock } from "@/components/copy";
import { Notice } from "@/components/notice";

type Props = { projectId: string; apiUrl: string; publicKey?: string; hasOrigin: boolean };

const TABS = ["Website", "React", "REST API"] as const;

export function Snippets({ projectId, apiUrl, publicKey, hasOrigin }: Props) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const key = publicKey ?? "pk_BUAT_KEY_DULU";

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (active + step + TABS.length) % TABS.length;
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Cara memasang" onKeyDown={onKeyDown} className="flex gap-6 border-b border-line">
        {TABS.map((name, index) => (
          <button
            key={name}
            ref={(node) => {
              tabs.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-selected={active === index}
            aria-controls={`${id}-panel`}
            tabIndex={active === index ? 0 : -1}
            onClick={() => setActive(index)}
            className={`-mb-px min-h-11 border-b-2 text-sm font-medium ${active === index ? "border-accent text-accent-deep" : "border-transparent text-muted hover:text-ink"}`}
          >
            {name}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${active}`} className="space-y-4">
        {active !== 2 && (!publicKey || !hasOrigin) && (
          <Notice kind="warning">
            {!publicKey && !hasOrigin
              ? "Daftarkan domain dan buat key publik dulu, supaya kode di bawah langsung jalan."
              : !publicKey
                ? "Buat key publik dulu, supaya kode di bawah langsung jalan."
                : "Daftarkan domain websitemu dulu. Tanpa itu, chat tidak akan muncul."}
          </Notice>
        )}
        {active === 0 && (
          <>
            <p className="text-sm text-soft">Tempel sebelum &lt;/body&gt; di setiap halaman yang ingin menampilkan chat. Bisa juga lewat WordPress atau Google Tag Manager.</p>
            <CodeBlock label="HTML" code={`<script src="${apiUrl}/widget.js" data-project="${projectId}" data-key="${key}" async></script>`} />
          </>
        )}
        {active === 1 && (
          <>
            <Notice kind="warning">Paket @knobase/widget belum dirilis ke npm. Sampai dirilis, pakai kode di tab Website, yang juga berfungsi di aplikasi React.</Notice>
            <CodeBlock
              label="React dan Next.js"
              code={`import { KnobaseChat } from "@knobase/widget/react";

<KnobaseChat
  projectId="${projectId}"
  publishableKey="${key}"
  apiUrl="${apiUrl}"
/>`}
            />
          </>
        )}
        {active === 2 && (
          <>
            <p className="text-sm text-soft">
              Panggil dari server dengan key rahasia. Kirim balik conversationId dari balasan untuk melanjutkan percakapan. Hapus &quot;stream&quot;: false
              untuk menerima jawaban sedikit demi sedikit (server-sent events).
            </p>
            <CodeBlock
              label="cURL"
              code={`curl ${apiUrl}/v1/projects/${projectId}/chat \\
  -H "Authorization: Bearer $KNOBASE_SECRET_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"message": "Jam buka toko?", "stream": false}'`}
            />
            <CodeBlock
              label="Contoh balasan"
              code={`{
  "conversationId": "8f0c...",
  "answer": "Toko buka setiap hari pukul 07.00 sampai 21.00. [1]",
  "answered": true,
  "sources": [{ "n": 1, "documentName": "faq.md", "heading": "Jam buka", "page": null }]
}`}
            />
          </>
        )}
      </div>
    </div>
  );
}
