// Tiap bunyi menempel di frame kejadiannya di gambar.
import {AKHIR, ANGKAT, BPM, DROP, END, FPS, FRAMES, MASUK, MATA, REKAP, SCENES, TANYA} from '../timing.ts';

export const MUSIC = {fps: FPS, bpm: BPM, frames: FRAMES, drop: DROP, end: END, key: 'D minor', preset: 'punchy'};

export const SFX = [
  {name: 'land', at: [SCENES.file[0], SCENES.dibalas[0], SCENES.pagi[0]], level: -35},
  {name: 'masuk', sound: 'ping', at: MASUK.filter((f) => f >= 0), level: -35},
  {name: 'angkat', sound: 'flip', at: [ANGKAT], level: -36},
  {name: 'lembar', sound: 'stamp', at: [DROP + 2], level: -42},
  {name: 'mata', sound: 'chime', at: [MATA], level: -33},
  {name: 'jawab', sound: 'press', at: TANYA.map((t) => t.a), level: -36},
  {name: 'sumber', sound: 'tick', at: TANYA.map((t) => t.sumber).filter(Boolean), level: -39},
  {name: 'rekap', sound: 'flip', at: REKAP, level: -37},
  {name: 'thump', at: [END], level: -37},
  {name: 'akhir', sound: 'ping', at: [AKHIR.tanya, AKHIR.jawab], level: -35},
  {name: 'tekan', sound: 'press', at: [AKHIR.tekan], level: -34},
];
