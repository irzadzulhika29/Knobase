import { CHAT_PER_MINUTE, MAX_MESSAGE_CHARS, PUBLIC_CHAT_PER_VISITOR_DAY } from "@knobase/core/limits";

/** Satu sumber untuk halaman dokumentasi dan perintah AI agent, supaya keduanya tidak pernah berbeda. */

export const SECRET_ENV = "KNOBASE_SECRET_KEY";

export type Row = { name: string; note?: string; text: string };

export const REQUEST_FIELDS: Row[] = [
  { name: "message", note: "teks, wajib", text: `Pertanyaan pengguna, maksimal ${MAX_MESSAGE_CHARS.toLocaleString("id-ID")} karakter.` },
  { name: "conversationId", note: "teks, opsional", text: "ID dari balasan sebelumnya. Kosongkan untuk memulai percakapan baru." },
  { name: "stream", note: "true atau false, bawaan true", text: "false mengirim satu JSON utuh. true mengirim jawaban sedikit demi sedikit." },
];

export const RESPONSE_FIELDS: Row[] = [
  { name: "conversationId", note: "teks", text: "Simpan, lalu kirim lagi di pertanyaan berikutnya supaya bot ingat konteksnya." },
  { name: "answer", note: "teks", text: "Jawaban dalam Markdown sederhana. Angka seperti [1] menunjuk ke sources." },
  { name: "answered", note: "true atau false", text: "false berarti jawabannya tidak ada di file, dan answer berisi kalimat cadangan dari persona." },
  { name: "sources", note: "daftar", text: "Sumber yang dikutip: n, documentName, heading, page. Kosong bila sumber disembunyikan di pengaturan jawaban." },
];

export const STREAM_EVENTS: Row[] = [
  { name: "delta", text: "Potongan teks jawaban. Sambung semua text sesuai urutan datangnya." },
  { name: "sources", text: "Daftar sumber. Tidak dikirim bila tidak ada sumber." },
  { name: "done", text: "Jawaban selesai. Berisi conversationId dan answered." },
  { name: "error", text: "Jawaban terputus di tengah jalan. Berisi code dan message." },
];

export const ERRORS: Row[] = [
  { name: "400", note: "invalid_body, invalid_message", text: "Isi permintaan bukan JSON yang benar, atau message kosong atau terlalu panjang." },
  { name: "401", note: "invalid_key", text: "Key tidak dikirim, salah, atau sudah dicabut." },
  { name: "403", note: "secret_key_in_browser, origin_not_allowed", text: "Key rahasia dipakai dari browser, atau domain belum didaftarkan untuk key publik." },
  { name: "404", note: "not_found", text: "Percakapan tidak ditemukan. Ulangi tanpa conversationId." },
  { name: "413", note: "too_large", text: "Isi permintaan lebih dari 32 KB." },
  { name: "429", note: "rate_limited", text: "Terlalu banyak permintaan. Tunggu sesuai header Retry-After, dalam detik." },
  { name: "429", note: "quota_exceeded", text: "Kredit bulan ini atau jatah hari ini habis. Mengulang permintaan tidak membantu." },
  { name: "502, 503", note: "provider_error, model_unavailable", text: "Layanan AI sedang bermasalah. Coba lagi beberapa saat kemudian." },
];

export const LIMITS = `Key rahasia: ${CHAT_PER_MINUTE.sk} permintaan per menit. Key publik: ${CHAT_PER_MINUTE.pk} per menit dan ${PUBLIC_CHAT_PER_VISITOR_DAY} per hari untuk tiap pengunjung. Satu jawaban paling lama 60 detik.`;

export const RESPONSE_SAMPLE = `{
  "conversationId": "8f0c1c52-6b0e-4c1b-9d57-2f6f0a3f7f11",
  "answer": "Toko buka setiap hari pukul 07.00 sampai 21.00. [1]",
  "answered": true,
  "sources": [
    { "n": 1, "documentName": "faq.md", "heading": "Jam buka", "page": null }
  ]
}`;

export const ERROR_SAMPLE = `{
  "error": {
    "code": "invalid_key",
    "message": "API key tidak ada, salah, atau sudah dicabut."
  }
}`;

export const STREAM_SAMPLE = `event: delta
data: {"text":"Toko buka setiap hari "}

event: delta
data: {"text":"pukul 07.00 sampai 21.00. [1]"}

event: sources
data: {"sources":[{"n":1,"documentName":"faq.md","heading":"Jam buka","page":null}]}

event: done
data: {"conversationId":"8f0c1c52-6b0e-4c1b-9d57-2f6f0a3f7f11","answered":true}`;

export const endpointOf = (apiUrl: string, projectId: string) => `${apiUrl}/v1/projects/${projectId}/chat`;

export const codeSamples = (endpoint: string) => [
  {
    name: "cURL",
    code: `curl ${endpoint} \\
  -H "Authorization: Bearer $${SECRET_ENV}" \\
  -H "Content-Type: application/json" \\
  -d '{"message": "Jam buka toko?", "stream": false}'`,
  },
  {
    name: "JavaScript",
    code: `// Jalankan di server, bukan di browser.
const response = await fetch("${endpoint}", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.${SECRET_ENV}}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ message: "Jam buka toko?", stream: false }),
});
const result = await response.json();
if (!response.ok) throw new Error(result.error.message);

console.log(result.answer);
console.log(result.conversationId); // kirim lagi di pertanyaan berikutnya`,
  },
  {
    name: "Python",
    code: `import os
import requests

response = requests.post(
    "${endpoint}",
    headers={"Authorization": f"Bearer {os.environ['${SECRET_ENV}']}"},
    json={"message": "Jam buka toko?", "stream": False},
    timeout=65,
)
result = response.json()
if not response.ok:
    raise RuntimeError(result["error"]["message"])

print(result["answer"])
print(result["conversationId"])  # kirim lagi di pertanyaan berikutnya`,
  },
];

export const followUpSample = `{
  "message": "Kalau hari Minggu?",
  "conversationId": "8f0c1c52-6b0e-4c1b-9d57-2f6f0a3f7f11",
  "stream": false
}`;

const list = (rows: Row[]) => rows.map(({ name, note, text }) => `- \`${name}\`${note ? ` (${note})` : ""}: ${text}`).join("\n");
const block = (language: string, code: string) => `\`\`\`${language}\n${code}\n\`\`\``;

/** Ditempel ke AI agent milik pengguna. Hanya menyebut nama variabelnya; key rahasia tidak pernah ditulis di sini. */
export const agentPrompt = (endpoint: string) => `Hubungkan aplikasi di repositori ini ke chatbot Knobase lewat REST API. Chatbot itu menjawab dari file bisnis yang sudah diunggah, jadi jangan membuat RAG atau memanggil model AI sendiri.

## Aturan
1. Baca dulu kode yang ada, lalu ikuti framework, gaya, dan struktur yang sudah dipakai.
2. Key rahasia dibaca dari variabel lingkungan \`${SECRET_ENV}\`. Jangan menulis nilainya di kode, log, atau commit, dan jangan memintaku menempelkannya di chat. Aku mengisinya sendiri.
3. Panggil Knobase hanya dari server. Browser atau aplikasi HP memanggil route di server kita, lalu server yang meneruskannya ke Knobase.
4. Simpan \`conversationId\` per pengguna atau per sesi, lalu kirim lagi di pertanyaan berikutnya.
5. Tampilkan \`answer\` sebagai teks atau Markdown yang aman. Jangan memasukkannya sebagai HTML mentah.
6. Lindungi route kita sendiri dengan pembatas permintaan, karena setiap jawaban memakai kredit.

## Endpoint
\`POST ${endpoint}\`

Header: \`Authorization: Bearer <isi ${SECRET_ENV}>\` dan \`Content-Type: application/json\`

### Isi permintaan
${list(REQUEST_FIELDS)}

### Balasan bila \`stream\` bernilai false
${block("json", RESPONSE_SAMPLE)}
${list(RESPONSE_FIELDS)}

### Balasan bila \`stream\` bernilai true
Formatnya server-sent events (\`text/event-stream\`). Tiap blok dipisahkan satu baris kosong. Potongan jaringan bisa terbelah di mana saja, jadi kumpulkan dulu di buffer sebelum membaca bloknya.
${block("text", STREAM_SAMPLE)}
${list(STREAM_EVENTS)}

### Galat
Bentuknya selalu sama:
${block("json", ERROR_SAMPLE)}
${list(ERRORS)}

### Batas
${LIMITS}

## Selesai bila
- Ada satu fungsi atau modul di server untuk memanggil Knobase, dan satu route yang memakainya.
- Pertanyaan lanjutan memakai \`conversationId\` yang sama.
- Galat 429 dan 5xx ditangani dengan pesan yang ramah untuk pengguna.
- \`${SECRET_ENV}\` tercantum tanpa nilai di contoh file env, dan file env aslinya diabaikan git.
- Kamu menjelaskan cara mencobanya, termasuk di mana aku mengisi \`${SECRET_ENV}\`.`;

export const widgetSamples = (apiUrl: string, projectId: string, key: string) => [
  {
    name: "Website",
    text: "Tempel sebelum </body> di setiap halaman yang ingin menampilkan chat. Di WordPress, tempel di bagian Footer lewat plugin penyisip kode.",
    label: "HTML",
    code: `<script src="${apiUrl}/widget.js" data-project="${projectId}" data-key="${key}" async></script>`,
  },
  {
    name: "Next.js",
    text: "Tempel di app/layout.tsx, di dalam <body>, supaya chat ada di semua halaman. Untuk React dengan Vite, pakai kode tab Website di index.html.",
    label: "app/layout.tsx",
    code: `import Script from "next/script";

<Script src="${apiUrl}/widget.js" data-project="${projectId}" data-key="${key}" />`,
  },
  {
    name: "Tag Manager",
    text: "Buat tag Custom HTML dengan pemicu All Pages. Kodenya berbeda karena Tag Manager membuang atribut data- dari tag script biasa.",
    label: "Custom HTML",
    code: `<script>
  (function () {
    var s = document.createElement("script");
    s.src = "${apiUrl}/widget.js";
    s.async = true;
    s.setAttribute("data-project", "${projectId}");
    s.setAttribute("data-key", "${key}");
    document.body.appendChild(s);
  })();
</script>`,
  },
];
