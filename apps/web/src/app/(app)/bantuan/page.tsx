import type { Metadata } from "next";
import { Sheet, SheetBody } from "@/components/sheet";

export const metadata: Metadata = { title: "Bantuan" };

const STEPS = [
  ["Buat project", "Satu project adalah satu chatbot dengan satu endpoint."],
  ["Unggah file", "PDF, DOCX, TXT, atau MD, maksimal 20 MB per file. Tunggu sampai statusnya Siap."],
  ["Atur persona", "Tentukan nama, peran, model AI, gaya bahasa, dan kalimat saat bot tidak tahu."],
  ["Coba di Playground", "Tanyakan hal yang biasa ditanyakan pelanggan, termasuk yang tidak ada di file."],
  ["Pasang di website", "Buka API & Pemasangan, daftarkan domainmu, lalu tempel satu baris kode. Punya aplikasi sendiri? Pilih Ngoding sendiri."],
];

const QUESTIONS = [
  [
    "Kenapa bot menjawab tidak tahu?",
    "Bot hanya menjawab dari file di project itu. Buka Percakapan, pilih yang tidak terjawab, lalu tambahkan informasinya ke file.",
  ],
  [
    "Kenapa file berstatus Gagal?",
    "Alasannya tertulis di bawah nama file. Yang paling sering: PDF berisi hasil pindaian gambar, sehingga tidak ada teks yang bisa dibaca.",
  ],
  [
    "Bagaimana memperbarui isi file?",
    "Unggah versi barunya, lalu hapus yang lama. Selama keduanya ada, bot bisa mengutip informasi lama.",
  ],
  [
    "Berapa lama widget mengingat pengunjung?",
    "7 hari sejak pesan terakhir, di browser yang sama. Pengunjung bisa menghapusnya dengan tombol Mulai percakapan baru di kepala chat. Riwayatnya tetap ada di Percakapan.",
  ],
  ["Apa itu kredit?", "Satuan pemakaian balasan. Model hemat memakai 1 kredit per balasan, model yang lebih teliti memakai lebih banyak."],
  [
    "Apa beda key pk_ dan sk_?",
    "pk_ dipakai di browser dan hanya berlaku di domain yang kamu daftarkan. sk_ dipakai dari server dan harus dirahasiakan.",
  ],
];

export default function HelpPage() {
  return (
    <Sheet title="Bantuan">
      <SheetBody className="max-w-3xl">
        <h2 className="font-display text-lg font-bold">Dari file ke chatbot</h2>
        <ol className="mt-3 divide-y divide-line">
          {STEPS.map(([title, text], index) => (
            <li key={title} className="grid grid-cols-[2.75rem_1fr] py-3.5">
              <span className="grid size-7 place-items-center rounded-lg bg-accent-soft text-sm font-semibold text-accent-deep tabular-nums">{index + 1}</span>
              <div>
                <h3 className="font-medium">{title}</h3>
                <p className="text-sm text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <h2 className="mt-10 font-display text-lg font-bold">Pertanyaan umum</h2>
        <dl className="mt-3 divide-y divide-line">
          {QUESTIONS.map(([question, answer]) => (
            <div key={question} className="py-3.5">
              <dt className="font-medium">{question}</dt>
              <dd className="mt-0.5 max-w-[65ch] text-sm text-muted">{answer}</dd>
            </div>
          ))}
        </dl>
      </SheetBody>
    </Sheet>
  );
}
