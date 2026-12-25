# Knobase Fase 1–4 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pemilik bisnis bisa daftar, membuat project, mengunggah file, mengatur persona, lalu memasang chatbot di website lewat satu endpoint.

**Architecture:** `packages/core` memegang semua logika (DB, RAG, AI, chat, kuota) dan dipakai langsung sebagai sumber TypeScript oleh `apps/web` (Next.js) dan `apps/api` (Hono + worker pg-boss). Provider AI berada di balik antarmuka kecil dengan implementasi palsu yang deterministik, sehingga semua tes jalan tanpa API key.

**Tech Stack:** Node 24, TypeScript, npm workspaces, Next.js 16, Hono 5, Drizzle, Postgres 17 + pgvector, pg-boss, Better Auth, Vercel AI SDK 7, Tailwind 4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-25-knobase-design.md`

## Global Constraints

- Node menjalankan `.ts` secara langsung: impor relatif memakai ekstensi `.ts`, hanya sintaks yang bisa dihapus (tanpa `enum` dan parameter property).
- Port: web 3001, API 4000, Postgres 5433. Port 3000 dipakai program lain milik pengguna; jangan diganggu.
- Setiap fungsi repository tenant menerima `workspaceId` sebagai argumen wajib setelah `db`.
- File: PDF, DOCX, TXT, MD; maks. 20 MB. Embedding 1024 dimensi. Potongan sekitar 500 token. Konteks 6 potongan.
- Kredit: Haiku 5.5 = 1, Sonnet 5.6 = 20. Default 500 kredit per workspace per bulan.
- Jangan mengirim `temperature` ke provider mana pun.
- Teks antarmuka berbahasa Indonesia. Kontras teks minimal 4,5:1.
- Commit lokal saja: tanpa push, tanpa publikasi npm. Rahasia hanya di `.env` yang diabaikan git.

## Review Focus

1. **File yang sama diunggah dua kali** → ditolak dengan pesan "sudah ada", bukan menggandakan jawaban. (Task 7)
2. **File dihapus saat worker masih memprosesnya** → tidak ada potongan yatim dan worker tidak crash. (Task 7)
3. **Provider AI gagal di tengah jawaban** → kredit kembali, pengguna melihat pesan galat yang jelas. (Task 11)
4. **Pesan kosong atau sangat panjang** (>2.000 karakter) → 400 dengan penjelasan, tanpa memotong kredit. (Task 11, 13)
5. **Isi file menyuruh bot mengabaikan aturan** → diperlakukan sebagai data. (Task 10 menguji susunan prompt, evaluasi live menguji perilakunya)

## Struktur File

```
docker-compose.yml  .env.example  vitest.config.ts  playwright.config.ts
packages/core/src/
  env.ts  db/{client,migrate}.ts  db/schema/{auth,app}.ts
  projects.ts  documents.ts  personas.ts  api-keys.ts  conversations.ts  quota.ts  rate-limit.ts
  storage.ts  queue.ts
  rag/{extract,chunk,rrf,retrieve,ingest}.ts
  ai/{catalog,types,live,fake,index}.ts
  chat/{prompt,answer-filter,engine}.ts
apps/api/src/{server,app,worker}.ts
apps/web/src/{app,components,lib}/...
packages/widget/src/{client,element,styles,index,react,script}.ts(x)
examples/website.html   evals/{docs/*,questions.json,run.ts}   e2e/*.spec.ts
```

---

## Fase 1: Fondasi

### Task 1: Monorepo, database, migrasi

**Produces:** `createDb(url: string): { db: Db; pool: Pool }`, `migrate(url: string): Promise<void>`, `loadEnv(): Env`, semua tabel di `db/schema`.

- [ ] Tes `db.test.ts`: setelah `migrate`, ekstensi `vector` aktif, tabel `project` dan `chunk` ada, dan menjalankan `migrate` dua kali tidak gagal.
- [ ] Buat workspace npm, Compose (`pgvector/pgvector:pg17`, port 5433, volume bernama), skema, migrasi. `chunk.tsv` adalah kolom generated `to_tsvector('simple', text)`.
- [ ] Tes memakai database terpisah `knobase_test` yang dibuat oleh `globalSetup`.
- [ ] `npm test` lulus, commit.

### Task 2: Repository project dan isolasi tenant

**Produces:** `createProject(db, workspaceId, { name }): Promise<Project>`, `listProjects(db, workspaceId)`, `getProject(db, workspaceId, projectId): Promise<Project | null>`, `updateProject(db, workspaceId, projectId, patch)`, `deleteProject(db, workspaceId, projectId): Promise<boolean>`.

- [ ] Tes: `createProject` ikut membuat persona default; workspace B mendapat `null`/`false` saat membaca, mengubah, atau menghapus project milik A; nama kosong atau >80 karakter ditolak.
- [ ] Implementasi, tes lulus, commit.

### Task 3: Login dan workspace otomatis

**Produces:** `auth` (Better Auth, email + kata sandi, plugin organization), `requireWorkspace(): Promise<{ userId, userName, workspaceId }>` di `apps/web/src/lib/session.ts`.

- [ ] Tes: pendaftaran lewat `auth.api.signUpEmail` menghasilkan tepat satu organization dengan pengguna sebagai `owner`.
- [ ] Halaman `/masuk` dan `/daftar`; halaman dashboard mengalihkan ke `/masuk` tanpa sesi.
- [ ] Tes lulus, commit.

### Task 4: Kerangka dashboard sesuai acuan

**Produces:** token Tailwind di `globals.css`, komponen `AppShell`, `Sidebar`, `TopBar`, `Button`, `EmptyState`, halaman `/projects` dan `/projects/[projectId]/...`.

- [ ] Bangun panel membulat, sidebar (menu project, kuota, paket), bar atas, daftar project, buat/ubah/hapus project. Hapus meminta konfirmasi dengan mengetik nama project.
- [ ] Periksa di browser: 1440 px dan 375 px, bandingkan dengan acuan, navigasi keyboard, konsol bersih. Commit.

## Fase 2: Pengetahuan

### Task 5: Penyimpanan, ekstraksi, pemotongan

**Produces:** `FileStore { put(key, bytes), get(key), delete(key) }`, `createDiskStore(root)`, `extract(mime, bytes): Promise<Section[]>` dengan `Section = { heading?: string; page?: number; text: string }`, `chunkSections(sections, opts?): ChunkInput[]`.

- [ ] Tes penyimpanan: key berisi `..` ditolak.
- [ ] Tes ekstraksi: MD dan DOCX mempertahankan heading, PDF membawa nomor halaman, PDF tanpa teks melempar `ExtractError` berkode `no_text`.
- [ ] Tes potongan: tidak ada potongan >2.400 karakter, potongan bertetangga tumpang tindih, heading ikut di setiap potongan, tidak ada kata yang hilang.
- [ ] Implementasi, tes lulus, commit.

### Task 6: Embedding, rerank, pencarian hibrida

**Produces:** `Embedder { model, embed(texts, kind: 'document' | 'query') }`, `Reranker { rerank(query, texts, topK) }`, `rrf(lists: string[][], k?): string[]`, `retrieve(deps, { workspaceId, projectId, query, limit? }): Promise<RetrievedChunk[]>`.

- [ ] Tes `rrf`: item yang muncul di dua daftar mengalahkan item peringkat 1 di satu daftar.
- [ ] Tes `retrieve`: hanya mengembalikan potongan dari project yang diminta; kode produk persis (`SKU-8841`) ditemukan lewat full-text.
- [ ] Implementasi live memakai Voyage (`voyage-4`, `rerank-3-lite`) dan versi palsu berbasis hash kata. Commit.

### Task 7: Dokumen, queue, worker

**Produces:** `uploadDocument(deps, workspaceId, projectId, { name, mime, bytes }): Promise<Document>`, `listDocuments`, `deleteDocument`, `retryDocument`, `ingestDocument(deps, documentId)`, `createQueue(url)`; status `queued | processing | ready | failed`.

- [ ] Tes: unggah → `ingestDocument` → `ready` dengan potongan; duplikat ditolak; tipe berkas dicek dari isinya, bukan hanya ekstensi; dihapus di tengah proses tidak meninggalkan potongan; gagal menyimpan alasan; ingest ulang tidak menggandakan potongan.
- [ ] `apps/api/src/worker.ts` memproses job dengan 3 kali percobaan ulang. Commit.

### Task 8: Halaman File

- [ ] Tabel sesuai acuan (nama, status, tanggal, ukuran, menu), unggah banyak file dengan tarik-lepas, pencarian nama, status diperbarui otomatis selama ada yang diproses, alasan gagal terlihat, "Coba lagi", hapus dengan konfirmasi.
- [ ] Periksa di browser dengan worker berjalan. Commit.

### Task 9: Evaluasi pencarian

- [ ] `evals/docs` (toko fiktif: FAQ, katalog, kebijakan retur) dan 30 pertanyaan, 8 di antaranya tanpa jawaban. `npm run eval -- --retrieval` mencetak hit@6 dan daftar yang meleset. Commit.

## Fase 3: Chat

### Task 10: Persona, prompt, katalog, kuota

**Produces:** `getPersona`, `updatePersona`, `buildPrompt({ persona, chunks }): string`, `MODEL_CATALOG`, `availableModels(env)`, `reserveCredits(db, workspaceId, cost): Promise<boolean>`, `refundCredits`, `getUsage`.

- [ ] Tes prompt: aturan platform mendahului persona; isi potongan dibungkus sebagai data dan tidak bisa menutup pembungkusnya sendiri; kalimat "tidak tahu" tidak ditaruh sebagai fakta.
- [ ] Tes kuota: 20 `reserveCredits` bersamaan dengan sisa 5 menghasilkan tepat 5 sukses; bulan baru mulai dari nol.
- [ ] Implementasi, commit.

### Task 11: Mesin chat

**Produces:** `chat(deps, input): AsyncGenerator<ChatEvent>` dengan `ChatEvent = { type: 'delta', text } | { type: 'sources', sources } | { type: 'done', conversationId, answered } | { type: 'error', code, message }`, serta `AnswerFilter { push(delta): string; end(): { text: string; noAnswer: boolean; cited: number[] } }`.

- [ ] Tes `AnswerFilter`: penanda `[[NO_ANSWER]]` yang terpotong di antara delta tidak pernah bocor; kutipan `[9]` yang tidak ada dibuang; `[1]` dipertahankan.
- [ ] Tes mesin: jawaban tersimpan dengan sumber; pertanyaan tanpa jawaban memakai kalimat persona dan `answered = false`; galat provider mengembalikan kredit; kuota habis → `quota_exceeded`; pesan kosong/terlalu panjang → `invalid_message`; `conversationId` milik project lain ditolak.
- [ ] Implementasi, commit.

### Task 12: Persona, playground, pilihan model

- [ ] Halaman Persona (form + playground berdampingan), pilihan model dengan bobot kredit, penanda "Mode simulasi" bila memakai provider palsu, kuota di sidebar hidup.
- [ ] Periksa di browser, commit.

## Fase 4: Website

### Task 13: API key dan endpoint publik

**Produces:** `createApiKey(db, workspaceId, projectId, { kind: 'pk' | 'sk', name })`, `verifyApiKey(db, projectId, key)`, `setAllowedOrigins`, `hitRateLimit(db, key, limit, windowSec)`, `createApp(deps): Hono`.

- [ ] Tes: `sk_` disimpan sebagai hash; `pk_` dari origin tak terdaftar → 403; key project lain → 401; key dicabut → 401; melewati batas → 429 dengan `Retry-After`; SSE dan JSON sama-sama jalan; galat tidak membocorkan detail internal.
- [ ] Implementasi, commit.

### Task 14: Widget

**Produces:** `<knobase-chat>`, `KnobaseChat` (React), `widget.js` (IIFE yang membaca `data-project` dan `data-key`).

- [ ] Tes: parser SSE menangani event yang terpotong; markdown aman (`<img onerror>` tampil sebagai teks); hanya tautan `http(s)` dan `mailto` yang aktif.
- [ ] Shadow DOM, fokus terjebak di dialog saat layar penuh, Escape menutup, warna aksen dengan warna teks yang dihitung agar terbaca. Commit.

### Task 15: Halaman API & Pemasangan, Percakapan, contoh

- [ ] Kelola key dan domain, potongan kode siap salin, daftar percakapan dengan penanda "tidak terjawab", `examples/website.html`. Commit.

### Task 16: Uji menyeluruh

- [ ] Playwright: daftar → project → unggah → playground → widget di origin lain → domain tak terdaftar ditolak.
- [ ] Screenshot desktop dan ponsel dibandingkan dengan acuan. README singkat cara menjalankan. Commit.
