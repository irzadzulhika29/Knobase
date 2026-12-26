# Knobase

Ubah file bisnis menjadi satu chatbot yang menjawab pelanggan. Unggah FAQ, katalog, atau SOP ke sebuah project, atur personanya, lalu pasang di website dengan satu baris kode atau panggil lewat REST API. WhatsApp dan Instagram menyusul.

Bot hanya menjawab dari file dan mencantumkan sumbernya. Kalau jawabannya tidak ada, bot memakai kalimat yang kamu tentukan, dan pertanyaannya muncul di menu Percakapan.

## Menjalankan di komputer sendiri

Butuh Node.js 24 dan Docker.

```sh
npm install
npm run setup                          # membuat .env dengan rahasia acak
npm run db:up                          # Postgres di Docker, port 5433
npm run db:migrate
npm run build -w @knobase/widget       # menghasilkan widget.js
npm run dev                            # web 3001, API 4000, worker
```

Buka http://localhost:3001 dan buat akun.

Tanpa API key, semuanya berjalan dalam **mode simulasi**: pencarian mencocokkan kata dan jawaban disalin dari file. Cukup untuk mencoba alurnya, bukan untuk menilai mutu jawaban.

## Memakai layanan sungguhan

| Data | Tempat | Variabel di `.env` |
|---|---|---|
| Potongan teks dan vektornya | Pinecone, satu namespace per project | `PINECONE_API_KEY` |
| Pembuatan vektor (BAAI/bge-m3) | Cloudflare Workers AI | `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` |
| Akun, project, dan riwayat chat | Supabase Postgres, Session pooler port 5432 | `DATABASE_URL` |
| File asli | Supabase Storage, bucket privat `knobase-files` | `SUPABASE_URL`, `SUPABASE_SECRET_KEY` |
| Gambar avatar bot | Supabase Storage, bucket publik `knobase-assets` | Sama seperti di atas |
| Email verifikasi dan lupa kata sandi | Resend | `RESEND_API_KEY`, `EMAIL_FROM` |
| Jawaban | Sumopod, atau langsung ke Claude, OpenAI, dan Gemini | `SUMOPOD_API_KEY`, atau `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY` |

Isi `.env`, lalu jalankan sekali:

```sh
npm run setup                          # menambahkan variabel yang belum ada di .env
npm run pinecone:setup                 # membuat index; jangan membuatnya lewat form di konsol
npm run supabase:setup                 # membuat kedua bucket dan mengunggah avatar
npm run db:migrate                     # membuat tabel di DATABASE_URL
```

File yang sudah diunggah diproses ulang otomatis saat tempat vektornya berganti, tetapi data tidak ikut pindah bila `DATABASE_URL` diganti.

Batas paket gratis yang perlu diingat: Pinecone 100 project (namespace) dan 500 pengurutan ulang per bulan, Supabase 500 MB database, 1 GB file, 15 koneksi, dan dijeda bila sepi sekitar seminggu.

### Email verifikasi dan lupa kata sandi

1. Buat API key di [resend.com](https://resend.com), lalu verifikasi domain pengirimnya di menu **Domains**.
2. Isi `.env`: `RESEND_API_KEY=re_...` dan `EMAIL_FROM=Knobase <halo@domainmu.com>`.

Tanpa domain sendiri, `EMAIL_FROM=Knobase <onboarding@resend.dev>` hanya bisa mengirim ke email pemilik akun Resend. Cukup untuk mencoba, tetapi orang lain tidak akan bisa mendaftar.

Begitu keduanya terisi, setiap akun wajib memverifikasi email sebelum masuk, termasuk akun lama: tautannya dikirim saat mereka mencoba masuk. Bila kosong, verifikasi dan lupa kata sandi mati; dengan `npm run dev`, tautan lupa kata sandi ditulis di terminal.

## Deploy ke Vercel

Dashboard, API publik, `widget.js`, dan pemrosesan file jalan di satu proyek Vercel. Vektor, database, dan file tetap di layanan pada tabel di atas, jadi semuanya harus sudah terisi dan `npm run db:migrate` sudah dijalankan.

1. Push repo ke GitHub, lalu di Vercel pilih **Add New > Project** dan impor repo-nya.
2. Isi **Root Directory** dengan `apps/web`. Setelan lain sudah ada di [vercel.json](apps/web/vercel.json).
3. Di **Environment Variables**, tempel isi `.env`, lalu tambahkan `CRON_SECRET` berisi teks acak minimal 16 karakter.
4. Tambahkan `DATABASE_CA_CERT` berisi sertifikat dari Supabase (**Database Settings > SSL Configuration > Download certificate**), tempel seluruh isinya. Tanpa ini server menolak berjalan, karena koneksi databasenya tidak bisa dipastikan sampai ke Supabase. Di komputer sendiri cukup isi `DATABASE_CA_FILE` dengan lokasi filenya.
5. Isi `RESEND_API_KEY` dan `EMAIL_FROM` sebelum pendaftaran dibuka untuk umum. Tanpa keduanya, siapa pun bisa mendaftar dengan email orang lain dan mendapat kredit gratis berkali-kali.
6. Klik **Deploy**.
7. Setelah memakai domain sendiri, isi `BETTER_AUTH_URL` dengan alamat itu lalu deploy ulang, karena sitemap dan canonical mengikutinya. Daftarkan domainnya di [Google Search Console](https://search.google.com/search-console), lalu kirim `https://domainmu/sitemap.xml`. Daftar halamannya ada di [site.ts](apps/web/src/lib/site.ts).

Yang disesuaikan sendiri saat jalan di Vercel ([env.ts](packages/core/src/env.ts)):

| Variabel | Menjadi |
|---|---|
| `BETTER_AUTH_URL`, `API_URL` | Alamat produksi proyek, bila isinya kosong atau masih `localhost` |
| `DATABASE_URL` | Port 6543, karena Session pooler hanya menampung 15 koneksi |
| `JOBS` | `inline`: file diproses fungsi web setelah membalas, tanpa worker |
| `TRUST_PROXY` | `true` |

File diunggah browser langsung ke Supabase Storage, karena Vercel membatasi isi permintaan 4,5 MB. File yang gagal karena gangguan dicoba lagi selama halaman File terbuka, atau oleh `/api/cron` sekali sehari.

Untuk mencoba susunan ini di komputer sendiri, set `E2E_SATU_SERVER=1` lalu jalankan `npm run test:e2e`.

## Mencoba widget di website lain

1. Di menu **API & Pemasangan**, jalur **Widget siap pakai**, tambahkan domain `http://localhost:5500` lalu klik **Buat kode pemasangan**.
2. Tempel kodenya ke [examples/website.html](examples/website.html).
3. Jalankan `npm run example`.

Untuk memanggil API dari aplikasi sendiri, buka jalur **Ngoding sendiri** di menu yang sama. Isinya endpoint, key rahasia, dokumentasi, dan perintah yang bisa disalin ke AI agent. Teksnya berasal dari [api-docs.ts](apps/web/src/lib/api-docs.ts).

## Susunan

| Folder | Isi |
|---|---|
| `apps/web` | Dashboard Next.js |
| `apps/api` | API publik, `widget.js`, dan worker pemroses file |
| `packages/core` | Database, pencarian, mesin chat, kuota, key |
| `packages/widget` | Web component `<knobase-chat>` dan wrapper React |
| `evals` | Dokumen dan pertanyaan contoh untuk mengukur mutu jawaban |
| `video` | Video iklan dan demo dari Remotion, dipasang terpisah ([cara membuatnya](video/README.md)) |

Keputusan desain ada di [docs/superpowers/specs](docs/superpowers/specs/2026-12-25-knobase-design.md).

## Memeriksa

```sh
npm test               # unit dan integrasi, butuh Postgres di Docker (LOCAL_DATABASE_URL)
npm run test:e2e       # alur lengkap di Microsoft Edge, dengan database terpisah
npm run eval           # ketepatan pencarian dan jawaban
npm run typecheck
```
