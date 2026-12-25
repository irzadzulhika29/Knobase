# Video Knobase

Dua video yang dibuat dari kode dengan [Remotion](https://remotion.dev). Folder ini punya `package.json` sendiri dan tidak ikut terpasang bersama aplikasi.

| Video | Ukuran | Isi |
|-|-|-|
| `iklan` | 1080×1920, 23,5 detik | Untuk Reels, TikTok, dan Shorts. [Naskah](src/iklan/SCRIPT.md) |
| `demo` | 1920×1080, 60 detik | Alur produk dari buat project sampai terpasang. [Naskah](src/demo/SCRIPT.md) |

```bash
cd video
npm install
npm run audio -- src/iklan     # musik dan efek suara, dibuat dari kode
npm run master iklan           # hasilnya di out/iklan/master.mp4
npm run studio                 # melihat dan mengubah di browser
```

Semua waktu ada di `src/<video>/timing.ts` dalam ketukan musik, jadi gambar dan suara selalu ikut bersamaan.
Pemeriksaan: `npm run stills`, `review`, `jumps`, dan `energy` diikuti nama video, lalu `npm run audio:check -- src/<video> --mp4 out/<video>/master.mp4`. Yang memakai video butuh `ffmpeg`.

## Layar di video demo

`npm run rekam` menjalankan aplikasi di port 3101, 4100, dan 5501, lalu memfoto tiap keadaannya. Perlu `npm run build` di akar repo, Docker menyala, dan key AI serta Pinecone di `.env`. Databasenya `knobase_eval` di komputer sendiri, dibuat ulang setiap kali, dan vektor contohnya dihapus dari Pinecone setelah selesai.

## Lisensi

Remotion gratis untuk perorangan dan perusahaan sampai 3 orang. Lebih dari itu perlu [lisensi](https://remotion.dev/license). Font Inter dan Schibsted Grotesk berlisensi OFL. Musik dan gambarnya dibuat untuk Knobase.
