import type { Env } from "@knobase/core/env";
import { chatIsSimulated, searchIsSimulated } from "@knobase/core/ai/catalog";
import { Notice } from "./notice";

/** Muncul selama key AI belum diisi, supaya mutu simulasi tidak dikira mutu produk. */
export function SimulationNote({ env, className }: { env: Env; className?: string }) {
  const chat = chatIsSimulated(env);
  if (!chat && !searchIsSimulated(env)) return null;
  return (
    <Notice kind="warning" className={className}>
      <strong className="font-semibold">Mode simulasi.</strong>{" "}
      {chat
        ? "Bot hanya menyalin kalimat dari file yang katanya cocok, dan persona belum berpengaruh. Isi API key di .env untuk memakai AI sungguhan."
        : "Pencarian baru mencocokkan kata. Isi key Pinecone dan Cloudflare di .env supaya bot memahami maksud pertanyaan."}
    </Notice>
  );
}
