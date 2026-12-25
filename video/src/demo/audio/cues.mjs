import {AKHIR, BPM, CUTS, DROP, END, FPS, FRAMES, JAWAB, KETIK, KLIK, SIAP, b} from '../timing.ts';

export const MUSIC = {fps: FPS, bpm: BPM, frames: FRAMES, drop: DROP, end: END, key: 'D minor', preset: 'punchy'};
const typed = ([at, per], letters) => Array.from({length: letters}, (_, i) => Math.round(at + per * (i + 1))).filter((f, i) => f >= 0 && i % Math.max(1, Math.ceil(4 / per)) === 0);

export const SFX = [
  {name: 'land', at: CUTS.filter((f) => f !== END), level: -39},
  {name: 'klik', sound: 'press', at: Object.values(KLIK).filter((f) => f !== KLIK.ikon), level: -35},
  // Jatuh tepat bersama ketukan drum, jadi lebih pelan.
  {name: 'ikon', sound: 'press', at: [KLIK.ikon], level: -46},
  {name: 'ketik', sound: 'letter', at: [...typed(KETIK.gayo, 27), ...typed(KETIK.project, 15), ...typed(KETIK.nama, 4), ...typed(KETIK.peran, 51), ...typed(KETIK.jam, 28), ...typed(KETIK.cabang, 22), ...typed(KETIK.domain, 20)], level: -43},
  {name: 'jawab', sound: 'ping', at: [JAWAB.gayo[0], JAWAB.jam[0], JAWAB.cabang[0], b(113.4), b(115.6)], level: -36},
  {name: 'siap', sound: 'chime', at: [SIAP], level: -34},
  {name: 'thump', at: [END], level: -36},
  {name: 'tombol', sound: 'flip', at: [AKHIR.tombol], level: -37},
];
