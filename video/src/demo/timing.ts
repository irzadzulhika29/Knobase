export const FPS = 60;
export const BPM = 120;
export const BEAT = (FPS * 60) / BPM;
export const b = (beats: number) => Math.round(beats * BEAT);
export const SCALE = 1;
export const REVIEW_SCALE = 0.5;

export const FRAMES = b(120);
export const DROP = b(12);
export const END = b(112);
const from = (a: number, z: number) => [b(a), b(z)] as const;
export const SCENES = {
  hasil: from(0, 12), project: from(12, 24), file: from(24, 38), persona: from(38, 56), coba: from(56, 78), pasang: from(78, 94), website: from(94, 104), rekap: from(104, 112), akhir: from(112, 120),
};
export const CUTS = Object.values(SCENES).slice(1).map((s) => s[0]);

export type Line = {text: string; step?: number; from: number; to: number};
export const CAPTIONS: Record<Exclude<keyof typeof SCENES, 'akhir'>, Line[]> = {
  hasil: [{text: 'Ada yang nanya harga', from: -30, to: b(4.2)}, {text: 'Dijawab dari katalogmu', from: b(4.8), to: b(8.4)}, {text: 'Buatnya lima langkah', from: b(9), to: b(11.6)}],
  project: [{text: 'Buat project', step: 1, from: b(12.2), to: b(23.6)}],
  file: [{text: 'Tarik file bisnismu', step: 2, from: b(24.2), to: b(32.4)}, {text: 'Tunggu sampai siap', from: b(33), to: b(37.6)}],
  persona: [{text: 'Atur cara bicaranya', step: 3, from: b(38.2), to: b(47.4)}, {text: 'Pilih model AI', from: b(48), to: b(55.6)}],
  coba: [{text: 'Coba dulu di sini', step: 4, from: b(56.2), to: b(62)}, {text: 'Sumbernya selalu tertulis', from: b(62.6), to: b(67.4)}, {text: 'Tidak tahu ya bilang tidak tahu', from: b(71), to: b(77.6)}],
  pasang: [{text: 'Daftarkan domainmu', step: 5, from: b(78.2), to: b(85.4)}, {text: 'Salin satu baris kode', from: b(86), to: b(93.6)}],
  website: [{text: 'Langsung muncul di websitemu', from: b(94.2), to: b(103.6)}],
  rekap: [{text: 'Semua pertanyaan tercatat', from: b(104.2), to: b(111.6)}],
};

/** Klik di layar. Setiap klik juga berbunyi. */
export const KLIK = {
  kirimGayo: b(3), projectBaru: b(14.5), buatProject: b(20.5), lepas: b(28), nama: b(40), peran: b(42), model: b(48.6), pilih: b(51.4), simpan: b(53.4),
  kirimJam: b(59.4), kirimCabang: b(70), domain: b(79.6), tambah: b(83.6), buatKode: b(87), salin: b(90.4), ikon: b(98), tombol: b(117),
};
/** Mengetik: frame awal dan jumlah frame per huruf. */
export const KETIK = {gayo: [-54, 5], project: [b(15.4), 8], nama: [b(40.4), 9], peran: [b(42.4), 3], jam: [b(56.8), 2.5], cabang: [b(68), 2.5], domain: [b(80), 4]} as const;
export const JAWAB = {gayo: [b(4.4), 8], jam: [b(60.6), 6], cabang: [b(71.2), 8]} as const;
export const SIAP = b(32.5);
export const AKHIR = {logo: END, tombol: b(114.5)};

/** Teks contoh di kolom peran hilang begitu huruf pertama diketik, seperti di aplikasinya. */
export const STEPS: number[] = [KETIK.peran[0] + KETIK.peran[1]];
export const STILLS = [0, b(7), b(10), b(13.5), b(18), b(23), b(26.5), b(30), b(36), b(42), b(46), b(50.5), b(55), b(58.5), b(66), b(74), b(81), b(85), b(89), b(93), b(97), b(101), b(107), b(111), b(113), b(118)];
export const THUMBNAIL = b(66);
