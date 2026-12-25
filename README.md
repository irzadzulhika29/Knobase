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

Tanpa API key, semuanya berjalan dalam **mode simulasi**: pencarian mencocokkan kata dan jawaban disalin dari file. Cukup untuk mencoba alurnya, bukan untuk menilai mutu jawaban. Untuk AI sungguhan, isi `.env`, lalu jalankan ulang `npm run dev`:

| Variabel | Untuk |
|---|---|
| `VOYAGE_API_KEY` | Pencarian. File yang sudah diunggah diproses ulang otomatis saat worker menyala. |
| `ANTHROPIC_API_KEY` | Claude Haiku 5.5 (bawaan) dan Claude Sonnet 5.6 |
| `OPENAI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY` | Opsional, membuka model lain di Playground |

## Mencoba widget di website lain

1. Di menu **API & Pemasangan**, tambahkan domain `http://localhost:5500` dan buat key publik.
2. Tempel kodenya ke [examples/website.html](examples/website.html).
3. Jalankan `npm run example`.

## Susunan

| Folder | Isi |
|---|---|
| `apps/web` | Dashboard Next.js |
| `apps/api` | API publik, `widget.js`, dan worker pemroses file |
| `packages/core` | Database, pencarian, mesin chat, kuota, key |
| `packages/widget` | Web component `<knobase-chat>` dan wrapper React |
| `evals` | Dokumen dan pertanyaan contoh untuk mengukur mutu jawaban |

Keputusan desain ada di [docs/superpowers/specs](docs/superpowers/specs/2026-12-25-knobase-design.md).

## Memeriksa

```sh
npm test               # unit dan integrasi, butuh Postgres menyala
npm run test:e2e       # alur lengkap di Microsoft Edge, dengan database terpisah
npm run eval           # ketepatan pencarian dan jawaban
npm run typecheck
```
