# Knobase: SaaS chatbot RAG untuk website, WhatsApp, dan Instagram

## Context

Pemilik bisnis punya info di file (FAQ, katalog, SOP), tetapi pelanggannya bertanya lewat website, WhatsApp, dan Instagram. Knobase mengubah file itu menjadi satu chatbot yang bisa dipasang di ketiganya.

Alurnya: login → dapat workspace → buat project → unggah file → atur persona → dapat satu endpoint → pasang di channel.

Tujuan proyek: **portfolio dulu, tetapi fondasinya siap jadi bisnis**. Folder `D:\Dev\portfolio\knobase` baru berisi gambar acuan UI, jadi semua kode dibuat dari nol.

## Keputusan

**Pilihanmu**

| Topik | Keputusan |
|---|---|
| Stack | TypeScript penuh: Next.js, API dan worker Node terpisah, Supabase Postgres dan Storage, Pinecone |
| Koneksi WA/IG | Pelanggan menempel kredensial app Meta miliknya, webhook diarahkan ke kita |
| Model AI | Bisa ganti provider. Kita yang bayar, pelanggan memilih model per project, kuota berbobot |
| Persona | Pemilik mengatur peran, gaya jawaban, dan perilaku bot dari dashboard |
| Hosting | Lokal dulu lewat Docker Compose, kode dijaga agar mudah dipindah |

**Usulanku (koreksi kalau tidak cocok)**

- **Persona melekat ke project**, bukan workspace, karena 1 project = 1 chatbot. Satu workspace bisa punya bot CS dan bot HR yang berbeda.
- **Bot hanya menjawab dari file.** Kalimat "tidak tahu" dan kontaknya bebas diatur, tetapi menjawab dari pengetahuan umum tidak disediakan di v1. Alasannya: risiko mengarang info bisnis, dan Meta melarang AI sebagai fungsi utama di WhatsApp ([pasal 4.7](https://www.facebook.com/legal/Meta-Terms-for-WhatsApp-Business-Platform)).
- **Model default: Claude Haiku 5.5**, 1 kredit per balasan. Sonnet 5.6 = 20 kredit, sesuai rasio biayanya. Katalog berisi 28 model; yang utama tampil langsung di pemilih, sisanya di "Model lain". Kredit dihitung dari harga normal, bukan harga diskon. Model yang hanya buka jam tertentu tidak dimasukkan karena chatbot harus menjawab kapan saja.
- **Embedding dikunci di level platform**: `BAAI/bge-m3` lewat Cloudflare Workers AI (multibahasa, 1024 dimensi, $0,012 per 1 juta token). Model chat boleh diganti kapan saja, tetapi mengganti embedding berarti memproses ulang semua file.
- **npm workspaces**, karena pnpm belum terpasang di komputermu.

**Tidak masuk v1:** pembayaran, inbox balas manual, crawl URL, OCR PDF hasil scan, undangan anggota tim (skemanya disiapkan), tombol "Hubungkan" sekali klik, plugin WordPress (script tag sudah bisa dipakai di sana).

## Arsitektur

```
Website  ── widget (pk_) ──┐
Server   ── REST (sk_) ────┤→ apps/api ──→ mesin chat ──→ provider AI
WhatsApp ─┐                │      │              │
Instagram ┴─ webhook Meta ─┘      ↓              ↓
                               pg-boss  →   Supabase + Pinecone
apps/web (dashboard) ─────────────┴→ worker: proses file, balas WA/IG
```

```
apps/web         Next.js: login, dashboard, playground
apps/api         Hono: /v1, /webhooks/meta, widget.js  (server.ts dan worker.ts)
packages/core    db/ rag/ ai/ chat/ channels/ quota/ crypto/ storage/
packages/widget  @knobase/widget: web component, wrapper React, build script tag
examples/        halaman HTML statis dan app React
evals/           dokumen contoh dan set pertanyaan bahasa Indonesia
```

- **Auth:** Better Auth dengan plugin organization. Organization = workspace, dibuat otomatis saat daftar. Verifikasi email dan lupa kata sandi lewat Resend, aktif bila key-nya terisi. Tautannya berlaku 1 jam, paling banyak 5 email per akun per jam, dan balasan formulirnya tidak menunjukkan email mana yang terdaftar.
- **Queue:** pg-boss di Postgres, jadi tidak perlu Redis.
- **File:** antarmuka `FileStore` dengan driver disk lokal. Driver S3 ditambah saat deploy.
- **AI:** Vercel AI SDK di balik `packages/core/ai`. Provider palsu disediakan supaya tes dan demo jalan tanpa API key.

### Data inti

`project`, `persona` (1:1), `document` (`indexed_with` mencatat tempat vektor dan model embedding), `chunk` (hanya mode simulasi dan tes; aslinya di Pinecone, satu namespace per project), `api_key`, `channel` (kredensial terenkripsi), `conversation`, `message` (kutipan, `answered`, `external_message_id` unik per channel), `usage_event`. Semua tabel milik tenant menyimpan `workspace_id`.

### Proses file

Unggah (PDF, DOCX, TXT, MD; maks. 20 MB) → job → ekstrak teks (`unpdf`, `mammoth`) → potong per heading sekitar 500 token → embedding → status `ready`. PDF tanpa teks berstatus `failed` dengan alasan yang jelas, bukan diam-diam kosong.

### Alur jawaban

1. Cek key, origin, rate limit, lalu pesan kredit secara atomik (dikembalikan kalau gagal).
2. Kalau ada riwayat, tulis ulang pertanyaan agar berdiri sendiri.
3. Cari lewat vektor dan full-text dalam satu permintaan Pinecone (RRF), cocokkan ke tabel `document`, urutkan ulang dengan `bge-reranker-v2-m3` bila `RERANK=on`, ambil 6 teratas.
4. Susun prompt: aturan platform → persona → potongan bernomor → riwayat → pertanyaan. Isi file diperlakukan sebagai data, bukan instruksi.
5. Model mengutip dengan `[n]`; server memvalidasi nomornya. Cara ini berlaku sama di semua provider.
6. Kalau jawabannya tidak ada, model mengirim penanda khusus. Server menggantinya dengan kalimat "tidak tahu" milik persona dan mencatat pertanyaannya.

Jangan kirim `temperature` ke model Claude generasi ini, karena nilai non-default ditolak dengan error 400.

### Persona (diatur di dashboard)

Avatar, nama bot, peran dan instruksi bebas, gaya bahasa, bahasa jawaban, panjang jawaban, sapaan awal, contoh pertanyaan, kalimat "tidak tahu", dan kontak. Ada playground di sebelahnya untuk langsung mencoba.

### Endpoint per project

- `POST /v1/projects/{id}/chat` dengan `{ message, conversationId?, stream? }`. Balasannya SSE (`delta`, `sources`, `done`, `error`) atau JSON.
- `GET /v1/projects/{id}/widget-config` untuk nama, avatar, warna, dan sapaan.
- `pk_` untuk browser: terlihat publik, dibatasi domain, rate limit, dan batas harian.
- `sk_` untuk server: disimpan sebagai hash dan hanya tampil sekali.

Pemasangan di website:

```html
<script src="https://HOST/widget.js" data-project="..." data-key="pk_..." async></script>
```

```tsx
import { KnobaseChat } from "@knobase/widget/react";
<KnobaseChat projectId="..." publishableKey="pk_..." />
```

Halaman **API & Pemasangan** punya empat jalur. Dua yang pertama sudah jalan dan boleh dipakai bersamaan:

- **Widget siap pakai**: daftarkan domain, salin satu baris kode, lalu buka websitenya. Ada pratinjau popup di kanan bawah dan varian kode untuk Next.js dan Google Tag Manager.
- **Ngoding sendiri**: endpoint, key rahasia, dokumentasi, dan perintah untuk AI agent. Dokumentasi dan perintahnya berasal dari satu file (`apps/web/src/lib/api-docs.ts`). Perintah itu hanya menyebut variabel `KNOBASE_SECRET_KEY`, tidak pernah memuat nilainya.
- **WhatsApp** dan **Instagram**: halaman "segera hadir" dengan ilustrasi, sampai fase 5 dan 6 dikerjakan.

### WhatsApp dan Instagram

- `GET|POST /webhooks/meta/{channelId}`: cek verify token, cek `X-Hub-Signature-256` dengan App Secret pelanggan, buang duplikat, balas 200, lalu proses di worker.
- Pesan dalam satu percakapan diproses berurutan. Pesan gema dan status diabaikan, pesan non-teks dijawab dengan pemberitahuan.
- Balasan Instagram dipecah karena batasnya 1.000 byte. Format markdown disesuaikan per channel.
- Dashboard punya panduan setup, tombol "Tes koneksi", dan status token (kedaluwarsa atau ditolak).

### Keamanan

- Akses data hanya lewat repository yang wajib menerima `workspaceId`, dibuktikan dengan tes lintas tenant.
- Token Meta dienkripsi AES-256-GCM dan tidak pernah dikirim balik ke browser.
- Widget memakai Shadow DOM dan tidak merender HTML mentah dari model.
- Widget menyimpan percakapan di `localStorage` pengunjung selama 7 hari sejak pesan terakhir, supaya yang kembali bisa melanjutkan. Tombol "Mulai percakapan baru" menghapusnya. Di komputer bersama, orang berikutnya bisa membacanya selama belum dihapus.
- Menghapus file atau project ikut menghapus potongan, embedding, dan file aslinya lewat job yang dicoba ulang.
- Semua tabel memakai RLS tanpa policy, jadi Data API publik Supabase tidak bisa membacanya.
- Di Vercel, koneksi ke Supabase wajib diverifikasi dengan sertifikat (`DATABASE_CA_CERT`).
- Percobaan masuk dan daftar dihitung di Postgres, sehingga batasnya sama untuk semua salinan server.
- Tiap workspace dibatasi 10 project, 200 MB file, dan 200 unggahan per jam. Tiap pengunjung widget dibatasi 100 pesan per hari.
- Pengunjung widget memakai paling banyak 10% kredit bulanan per orang per hari dan 30% bersama-sama, dengan minimal 5 balasan. Key `sk_` tidak dibatasi harian karena dipakai server pelanggan.
- Kredit tidak kembali bila koneksi diputus setelah model dipanggil. Panjang riwayat dan jawaban dibatasi supaya biaya satu balasan punya batas atas.
- Pesan pengunjung dan isi file diperlakukan sebagai data di prompt. Model tidak punya alat atau akses data lain, jadi prompt injection paling jauh hanya mengubah isi balasannya. Rahasia tidak boleh ditulis di instruksi persona.
- DOCX yang isinya melebihi 40 MB setelah dibuka dan PDF di atas 2.000 halaman ditolak.
- Keanggotaan workspace dibaca di setiap permintaan. Alamat pengelolaan organisasi bawaan Better Auth tidak dibuka.

## Tampilan

Bentuk dashboard mengikuti gambar acuan "TaskFlow" dari pemilik project (kartu putih mengambang, sidebar terpisah, kartu statistik). Susunan halaman depan berawal dari drime.cloud, tetapi latarnya satu warna. Logo, nama, teks, dan gambar tetap milik Knobase.

```
┌ latar abu muda dengan cahaya hijau lembut ───────────────────────┐
│ ╭ Knobase ───────╮ ╭ (Cari project)              (RP) Nama ⌄ ╮   │
│ │ ▦ Ringkasan    │ ╰──────────────────────────────────────────╯   │
│ │ ▣ Semua project│ Ringkasan                      [+ Project baru]│
│ │ ▥ Pemakaian    │ ╭ Tidak terjawab ─╮ ╭ Aktivitas ───────╮       │
│ │ ────────────── │ ╰─────────────────╯ │                  │       │
│ │ (menu project) │ ╭ 103 ──╮ ╭ 168 ──╮ │                  │       │
│ │                │ ╰───────╯ ╰───────╯ ╰──────────────────╯       │
│ │                │ ╭ Percakapan ─────╮ ╭ File ────────────╮       │
│ │ Kredit 286/500 │ ╭ Pasang ──────────────────────────────╮       │
│ ╰────────────────╯ ╰──────────────────────────────────────╯       │
└──────────────────────────────────────────────────────────────────┘
```

- **Bentuk:** kartu putih bersudut 20px dengan bayangan lembut di atas latar abu muda. Tiap halaman punya judul besar di kiri dan aksi utama di kanan.
- **Warna:** hijau tua `#00261D` untuk teks dan bidang gelap, hijau terang `#56E16C` untuk tombol utama dan menu aktif. Lime dan biru hanya untuk grafik dan ilustrasi. Merah dan kuning hanya untuk status, jadi ikon file selalu netral.
- **Pemilih:** hanya dua gaya. Pemilih putih dengan pilihan aktif hijau tua untuk mengganti isi halaman (`segments.tsx`), dan garis bawah untuk tab di dalam kartu (`tabs.tsx`).
- **Grafik:** titik antarhari dihubungkan garis lurus, tanpa kurva dan tanpa bidang di bawahnya.
- **Halaman depan:** seluruh latarnya satu warna, `#E4FAE7`, tanpa gradasi atau cahaya; hanya kartu isi yang putih. Ikon hiasnya gambar 2.5D yang sekeluarga dengan maskot robot. Ikon SVG hanya untuk kontrol seperti menu, centang, dan buka-tutup.
- **Logo dan ikon:** logonya folder yang bicara. Semua ikon digambar sendiri di `components/icons.tsx` dengan gaya yang sama: terisi, sudut membulat, detail dilubangi, dan lapisan belakang yang lebih muda. Tidak memakai emoji atau ikon berwajah.
- **Huruf:** Schibsted Grotesk untuk judul dan angka, Inter untuk isi.
- **Yang sengaja diubah dari acuan:** teks putih di atas hijau terang berkontras 1,7:1, jadi tombol memakai teks hijau tua dan tautan memakai hijau yang lebih gelap.
- **Halaman depan (`/`):** statis, tanpa testimoni atau angka pelanggan karena memang belum ada. WhatsApp dan Instagram ditulis "Segera hadir". Gambar dashboardnya foto aplikasi dengan data contoh.
- **Ilustrasi:** objek 2.5D bergaya clay dengan palet yang sama, dibuat lewat Codex dan disimpan sebagai WebP transparan di samping halaman yang memakainya. Semuanya hiasan, jadi `alt` kosong.
- **Masuk dan daftar:** kartu dua sisi, form di kiri dan ilustrasi di kanan, setinggi layar sehingga tidak perlu digulir. Bubble chat di ilustrasi muncul satu per satu, lalu diam; tanpa animasi bila pengguna memilih gerak dikurangi. Tidak ada tombol masuk lewat Google atau Facebook karena belum didukung.
- **Playground:** ruang chat selebar halaman dan pas setinggi layar; yang menggulir hanya isi percakapannya. Hasil jawaban (sumber, panjang, gaya, bahasa) diatur dari tombol di dalam kotak ketik dan langsung tersimpan. Model yang dipilih di sini hanya untuk mencoba: tidak disimpan, dan layar menyebut model mana yang dipakai pelanggan.
- **Model AI:** diatur di Persona dan disimpan di `project.chat_model` bersama tombol Simpan. Widget dan API selalu membaca nilai itu; permintaan dari luar tidak bisa memilih model sendiri.
- **Ringkasan:** pertanyaan yang tidak terjawab paling menonjol dan dirinci per project, karena hanya itu yang bisa langsung ditindaklanjuti. Kartu pemasangan menyebut project yang filenya siap tetapi belum terpasang, dan hilang bila semuanya sudah.
- **Channel:** tidak punya menu sendiri. Status widget, WhatsApp, dan Instagram ada di API & Pemasangan.
- **Avatar bot:** tiga robot bawaan (`packages/core/src/avatars.ts`), pilihannya disimpan di `persona.avatar`. Gambarnya ada di `apps/web/public/avatar` dan disalin ke bucket publik `knobase-assets` oleh `npm run supabase:setup`; tanpa Supabase, server web yang menyajikannya. File pelanggan tetap di bucket privat. Bila website pelanggan memblokir gambarnya, widget cukup menampilkan nama bot.
- **Memuat halaman:** setiap halaman dashboard punya `loading.tsx` dengan judul asli dan kerangka seukuran isinya, tanpa tombol. Kerangka baru terlihat setelah 120 md supaya halaman yang cepat tidak berkedip. Halaman yang baru dibuka disimpan browser 30 detik, dan dikosongkan setiap kali ada yang disimpan.
- **Menu akun:** Pengaturan, Bantuan, dan Keluar ada di menu kanan atas. Di layar kecil juga ada di laci menu.
- **Menggulir:** header dan sidebar tetap di tempat, dan isi halaman menghilang di garis bawah header. Scrollbar tipis tanpa jalur.
- **Layar kecil:** ilustrasi masuk disembunyikan, sidebar menjadi laci, dan tabel menjadi daftar kartu.
- Semua nilai disimpan sebagai token Tailwind di satu tempat. Warna widget dipilih pemilik project.

## Tahapan

| Fase | Isi | Selesai jika |
|---|---|---|
| 1. Fondasi | Monorepo, Compose, skema DB, login, workspace, CRUD project, kerangka dashboard sesuai acuan | Daftar → otomatis punya workspace → bisa membuat project; tampilannya cocok saat disandingkan dengan acuan |
| 2. Pengetahuan | Unggah, worker, embedding, pencarian, set evaluasi | File berstatus `ready` dan pencarian lolos target evaluasi |
| 3. Chat | Mesin chat, persona, playground, pilihan model, kuota | Mengubah persona mengubah jawaban; kuota habis ditolak dengan rapi |
| 4. Website | API key, endpoint publik, widget, halaman panduan | Widget jalan di halaman HTML dari origin lain |
| 5. WhatsApp | Webhook, pengiriman, halaman koneksi | Chat dari ponsel ke nomor uji dibalas sesuai file |
| 6. Instagram | Sama, dengan adaptor Instagram | DM ke akun uji dibalas sesuai file |
| 7. Perapian | Pertanyaan tak terjawab, statistik, README, image produksi | Demo lengkap jalan dari nol mengikuti README |

**Persetujuan rencana ini mencakup fase 1–4.** Setelah itu aku berhenti supaya kamu bisa mencoba widget-nya sebelum masuk WhatsApp.

Langkah pertama setelah disetujui:

1. `git init`, simpan desain ini ke `docs/superpowers/specs/2026-12-25-knobase-design.md`.
2. Tulis rencana kerja rinci per fase dengan skill `writing-plans`.
3. Kerjakan fase 1 dengan pola tes dulu, commit lokal per bagian. Tidak ada push dan tidak ada publikasi ke npm tanpa kamu minta.

## Risiko

- **Instagram bisa tertahan di Meta.** Dokumentasinya mensyaratkan app berstatus Live dan verifikasi bisnis untuk produksi, dan [panduan app untuk bisnis sendiri](https://developers.facebook.com/documentation/business-messaging/instagram-messaging/app-review/apps-for-your-own-business) tetap menyebut App Review. Jadi menempel kredensial membebaskan *kita* dari review, tetapi pelanggan mungkin harus melewatinya sendiri. Fase 6 dimulai dengan uji kecil di akunmu sebelum membangun halamannya.
- **WhatsApp juga butuh app Live** agar semua webhook terkirim. Dokumentasinya tidak menyatakan apakah app untuk bisnis sendiri perlu App Review; ini dipastikan di awal fase 5.
- **Mutu Haiku untuk bahasa Indonesia belum diukur.** Evaluasi di fase 3 yang menentukan apakah default-nya tetap.

## Yang dibutuhkan darimu

- **Sebelum fase 1:** nyalakan Docker Desktop (saat dicek belum berjalan).
- **Fase 2–3:** isi sendiri API key Pinecone, Cloudflare, Supabase, dan Anthropic di `.env`. Sebelum ada key, semuanya jalan dengan provider palsu, tetapi mutu jawaban belum bisa dinilai.
- **Fase 5–6:** app Meta, nomor uji, akun Instagram profesional, dan tunnel HTTPS seperti `cloudflared`.

## Verifikasi

- **Unit (Vitest):** pemotongan teks, penggabungan hasil, validasi kutipan, enkripsi, tanda tangan webhook, pemecahan pesan.
- **Integrasi (Postgres di Docker):** unggah sampai `ready`, isolasi antar-workspace di setiap endpoint, kuota saat permintaan bersamaan, webhook ganda hanya dibalas sekali, tanda tangan salah ditolak.
- **E2E (Playwright):** daftar → project → unggah → persona → playground → widget di `examples/` pada origin berbeda; domain tak terdaftar ditolak.
- **Tampilan:** screenshot dashboard dan halaman depan di lebar desktop dan ponsel, kontras teks minimal 4,5:1; semua menu bisa dipakai lewat keyboard.
- **Evaluasi RAG:** sekitar 30 pertanyaan bahasa Indonesia, termasuk 8 yang jawabannya tidak ada di file. Target awal: potongan yang benar masuk 6 teratas pada ≥90% pertanyaan, dan ≥7 dari 8 pertanyaan tanpa jawaban ditolak dengan benar. Dijalankan untuk tiap model di katalog.
- **Manual:** kirim payload webhook bertanda tangan ke API lokal, lalu uji dengan ponsel sungguhan di fase 5–6.
