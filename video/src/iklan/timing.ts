// Semua waktu dalam ketukan. Musik (audio/cues.mjs) membaca angka yang sama. Rentang: awal ikut, akhir tidak.
export const FPS = 60;
export const BPM = 120;
export const BEAT = (FPS * 60) / BPM;
export const b = (beats: number) => Math.round(beats * BEAT);
/** Tempat pasangnya memutar 1080 piksel, jadi master tidak perlu diperbesar. */
export const SCALE = 1;
export const REVIEW_SCALE = 0.5;

export const FRAMES = b(47);
/** Lembar FAQ menyentuh folder. */
export const DROP = b(17);
export const END = b(41);

export const SCENES = {malam: [0, b(13)], file: [b(13), b(22)], dibalas: [b(22), b(35)], pagi: [b(35), END], akhir: [END, FRAMES]} as const;
export const CUTS = [b(13), b(22), b(35), END];

export type Line = {lines: string[]; from: number; to: number};
export const CAPTIONS: Record<'malam' | 'file' | 'dibalas' | 'pagi', Line[]> = {
  malam: [
    {lines: ['Ada yang nanya', 'jam 11 malam'], from: -30, to: b(4.4)},
    {lines: ['Kamu sudah tidur'], from: b(5), to: b(8.4)},
    {lines: ['Satu pelanggan pergi'], from: b(9.6), to: b(12.6)},
  ],
  file: [
    {lines: ['Padahal jawabannya', 'ada di filemu'], from: b(13.2), to: b(16.4)},
    {lines: ['Taruh di Knobase'], from: b(17.4), to: b(21.5)},
  ],
  dibalas: [
    {lines: ['Sekarang ada', 'yang membalas'], from: b(22.2), to: b(25.6)},
    {lines: ['Dari file', 'kamu sendiri'], from: b(26.2), to: b(29.6)},
    {lines: ['Tidak ada di file', 'tidak dikarang'], from: b(30.2), to: b(34.6)},
  ],
  pagi: [{lines: ['Bangun tidur', 'tinggal baca rekap'], from: b(35.2), to: b(40.6)}],
};

/** Pesan masuk di malam pembuka, dan jam yang tampil sejak frame itu. */
export const MASUK = [-20, b(2), b(5), b(8.5)];
/** Stabilo menyapu baris jam buka. */
export const STABILO = [b(13.9), b(15)] as const;
export const ANGKAT = b(16);
export const MATA = b(18.5);
/** Tiap tanya jawab: pertanyaan, titik mengetik, jawaban, lalu nama file. */
export const TANYA = [
  {q: b(22) - 30, ketik: b(22.6), a: b(23.5), sumber: b(25)},
  {q: b(26), ketik: b(26.6), a: b(27.3), sumber: b(28.6)},
  {q: b(30), ketik: b(30.6), a: b(31.4), sumber: 0},
];
export const REKAP = [b(36), b(36.75), b(37.5)];
export const AKHIR = {logo: END, tanya: b(42.5), jawab: b(43.5), tombol: b(44), tekan: b(45.5)};

export const STEPS: number[] = [];
export const STILLS = [0, b(2), b(7), b(11.5), b(15.5), b(16.6), b(17.5), b(20.5), b(24.8), b(29), b(33.5), b(38.5), b(43), b(46)];
export const THUMBNAIL = b(20.5);
