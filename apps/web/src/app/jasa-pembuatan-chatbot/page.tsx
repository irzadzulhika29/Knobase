import type { Metadata } from "next";
import Link from "next/link";
import { ChatCard, Unanswered } from "../_landing/chat-card";
import { Guide, List, Section, textLink } from "../_landing/guide";

export const metadata: Metadata = {
  title: "Jasa pembuatan chatbot atau buat sendiri?",
  description: "Bandingkan jasa pembuatan chatbot dengan membuat chatbot AI sendiri tanpa koding. Lihat kapan masing-masing cocok dan apa yang perlu disiapkan.",
  alternates: { canonical: "/jasa-pembuatan-chatbot" },
};

export default function ServicePage() {
  return (
    <Guide
      title="Jasa pembuatan chatbot atau buat sendiri?"
      lead="Kalau chatbot hanya perlu menjawab pertanyaan pelanggan dari informasi yang sudah ada, kamu bisa membuatnya sendiri tanpa koding."
      visual={
        <ChatCard className="w-full max-w-[430px]">
          <Unanswered />
        </ChatCard>
      }
      closing="Coba buat sendiri dulu"
    >
      <Section title="Kapan cukup buat sendiri">
        <List
          items={[
            "Pertanyaannya berulang, seperti jam buka, harga, ongkir, atau aturan retur.",
            "Jawabannya sudah ada di FAQ, katalog, daftar harga, atau SOP.",
            "Chatbot dipasang di website.",
          ]}
        />
        <p>
          Knobase adalah aplikasi untuk kebutuhan ini. Kamu mengunggah file, mengatur gaya bicara bot, lalu menempel satu baris kode di website. Jawabannya memakai{" "}
          <Link href="/chatbot-rag" className={textLink}>
            teknologi RAG
          </Link>
          , jadi bot mencari di filemu sebelum membalas.
        </p>
      </Section>
      <Section title="Kapan lebih cocok memakai jasa">
        <List
          items={[
            "Chatbot harus membuat pesanan, memproses pembayaran, atau mengubah data pelanggan.",
            "Chatbot perlu membaca data langsung dari kasir, gudang, atau sistem internal.",
            "Alur dan tampilannya harus dirancang khusus.",
          ]}
        />
        <p>Kalau kamu punya developer, REST API Knobase bisa dipakai untuk bagian tanya jawabnya, sementara fitur lainnya dibuat sendiri.</p>
      </Section>
      <Section title="Yang perlu ditanyakan ke penyedia jasa">
        <List
          items={[
            "Berapa biaya awalnya, dan berapa biaya bulanan untuk model AI dan server?",
            "Siapa yang memperbarui jawaban kalau harga atau aturan berubah?",
            "Apa yang dilakukan bot kalau tidak tahu jawabannya?",
            "Di mana data dan percakapan pelanggan disimpan, dan siapa yang bisa membukanya?",
            "Apa yang kamu terima kalau kerja samanya berhenti?",
          ]}
        />
      </Section>
      <Section title="Yang perlu disiapkan">
        <p>Untuk kedua pilihan, siapkan bahan yang sama:</p>
        <List
          items={[
            "Daftar pertanyaan yang paling sering masuk ke admin.",
            "File berisi jawaban terbaru, tanpa harga atau aturan lama.",
            "Kontak yang diberikan bot saat pertanyaannya tidak bisa dijawab.",
          ]}
        />
      </Section>
    </Guide>
  );
}
