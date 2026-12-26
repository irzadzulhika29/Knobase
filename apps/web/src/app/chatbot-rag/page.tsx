import type { Metadata } from "next";
import Link from "next/link";
import { Answered, ChatCard } from "../_landing/chat-card";
import { Guide, List, Section, textLink } from "../_landing/guide";

export const metadata: Metadata = {
  title: "Chatbot RAG: cara kerja dan cara membuatnya",
  description: "Chatbot RAG mencari jawaban di dokumen bisnismu sebelum membalas. Pelajari cara kerjanya, bedanya dengan chatbot biasa, dan cara membuatnya tanpa koding.",
  alternates: { canonical: "/chatbot-rag" },
};

const COMPARISON = [
  ["Chatbot dengan alur", "Balasan yang kamu tulis satu per satu", "Alurnya diubah manual"],
  ["Chatbot AI tanpa dokumen", "Pengetahuan umum model AI", "Tidak tahu informasi bisnismu"],
  ["Chatbot RAG", "Dokumen yang kamu unggah", "Dokumennya cukup diganti"],
];

export default function RagPage() {
  return (
    <Guide
      title="Chatbot RAG yang menjawab dari dokumenmu"
      lead="RAG (retrieval-augmented generation) membuat chatbot AI mencari informasi di dokumenmu dulu, baru menulis jawaban."
      visual={
        <ChatCard className="w-full max-w-[430px]">
          <Answered />
        </ChatCard>
      }
      closing="Coba chatbot RAG dengan dokumenmu"
    >
      <Section title="Cara kerja chatbot RAG">
        <List
          ordered
          items={[
            "Dokumen seperti FAQ, katalog, atau SOP dipecah menjadi potongan kecil dan disimpan supaya bisa dicari berdasarkan maknanya.",
            "Saat pelanggan bertanya, sistem mencari potongan yang paling sesuai dengan pertanyaannya.",
            "Model AI menulis jawaban dari potongan itu, dan sumbernya bisa ikut ditampilkan.",
          ]}
        />
        <p>Karena jawabannya berasal dari dokumen, risiko bot mengarang lebih kecil. Risikonya tidak hilang sama sekali, jadi coba dulu pertanyaan penting sebelum chatbot dipasang.</p>
      </Section>
      <Section title="Bedanya dengan chatbot lain">
        <div role="region" aria-label="Perbandingan jenis chatbot" tabIndex={0} className="overflow-x-auto rounded-card bg-surface">
          <table className="w-full min-w-[560px] text-left text-base">
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="px-5 py-4">Jenis</th>
                <th scope="col" className="px-5 py-4">Asal jawaban</th>
                <th scope="col" className="px-5 py-4">Kalau informasi berubah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {COMPARISON.map(([name, source, change]) => (
                <tr key={name}>
                  <th scope="row" className="px-5 py-4 font-semibold">{name}</th>
                  <td className="px-5 py-4">{source}</td>
                  <td className="px-5 py-4">{change}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="Kapan RAG cocok dipakai">
        <p>RAG cocok kalau jawabannya sudah tertulis di suatu tempat, misalnya jam buka, tarif layanan, aturan retur, atau panduan produk.</p>
        <p>
          Untuk data yang berubah setiap saat, seperti status pesanan atau sisa stok, dokumen saja tidak cukup. Chatbot perlu disambungkan ke sistemmu. Baca{" "}
          <Link href="/jasa-pembuatan-chatbot" className={textLink}>
            kapan perlu jasa pembuatan chatbot
          </Link>
          .
        </p>
      </Section>
      <Section title="Cara membuat chatbot RAG tanpa koding">
        <p>Di Knobase, pencarian dokumen dan model AI sudah disiapkan. Langkahnya:</p>
        <List
          ordered
          items={[
            "Unggah dokumen PDF, DOCX, TXT, atau MD, maksimal 20 MB per file.",
            "Atur nama bot, gaya bahasa, dan kalimat untuk saat bot tidak tahu.",
            "Coba pertanyaan yang biasa masuk ke admin di Playground.",
            "Tempel satu baris kode di websitemu, atau panggil lewat REST API.",
          ]}
        />
      </Section>
    </Guide>
  );
}
