import type {ReactNode} from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {FileText, Send} from '../../../apps/web/src/components/icons';
import rekaman from '../../rekam/rekaman.json';
import {blink, brand, DEEP, Face, fade, GREEN, INK, Lines, pop, settle, Text, WHITE} from '../brand';
import {useThemeFonts} from '../kit/fonts';
import {bezier, LINEAR, ramp} from '../kit/motion';
import {Pointer, pointerAt, pressAt, type Stop} from '../kit/pointer';
import {type Scene, Scenes} from '../kit/shot';
import {Soundtrack} from '../kit/soundtrack';
import {stack} from '../kit/theme';
import {SFX} from './audio/cues.mjs';
import {AKHIR, b, CAPTIONS, END, FRAMES, JAWAB, KETIK, KLIK, type Line, SCENES, SIAP} from './timing';

export const THEME = brand({w: 1920, h: 1080}, 84);
const {w: W, h: H} = THEME.frame;
const glide = bezier(THEME.motion.ease.glide);
type ShotName = keyof typeof rekaman.shots;
type SeqName = keyof typeof rekaman.seqs;
type BoxName = keyof typeof rekaman.boxes;
const mid = (name: BoxName, dx = 0.5, dy = 0.5) => { const k = rekaman.boxes[name]; return {x: k.x + k.w * dx, y: k.y + k.h * dy}; };

// Jendela aplikasi: kamera bergerak di dalamnya, dalam piksel layar aslinya (1280 × 800).
const V = {x: 96, y: 196, w: W - 192, h: 836};
type Cam = {at: number; x: number; y: number; z: number};
function camAt(frame: number, keys: Cam[], len = 84, bar = 0) {
  let c = keys[0];
  for (const k of keys.slice(1)) {
    const t = ramp(frame, [k.at - len, k.at], [0, 1], glide);
    c = {at: 0, x: c.x + (k.x - c.x) * t, y: c.y + (k.y - c.y) * t, z: c.z + (k.z - c.z) * t};
  }
  // Selalu ada gerak pelan ke dalam.
  const {width, height} = rekaman.size;
  const z = Math.max(V.w / width, c.z * (0.95 + 0.11 * ramp(frame, [keys[0].at, keys[0].at + 480], [0, 1.4], LINEAR)));
  const hw = V.w / 2 / z, hh = (V.h - bar) / 2 / z;
  return {z, x: Math.min(width - hw, Math.max(hw, c.x)), y: Math.min(height - hh, Math.max(hh, c.y))};
}
type Play = {seq: SeqName; at: number; per: number; to: number};
function Layar({frame, shots, plays = [], cam, stops, klik = [], bar, over}: {
  frame: number; shots: [ShotName, number][]; plays?: Play[]; cam: Cam[]; stops?: Stop[]; klik?: number[]; bar?: string; over?: (p: {x: number; y: number}) => ReactNode;
}) {
  const barH = bar ? 68 : 0;
  const c = camAt(frame, cam, 84, barH);
  // Jendelanya sendiri berputar pelan, jadi layar yang sedang dibaca tidak pernah beku.
  const putar = ramp(frame, [cam[0].at, cam[0].at + 600], [5, -5], LINEAR), angguk = Math.sin((frame - cam[0].at) / 90) * 1.2;
  const f = Math.floor(frame);
  const now = shots.reduce((n, [, at], i) => (f >= at ? i : n), 0);
  const p = stops && pointerAt(frame, stops, 36);
  const press = Math.max(0, ...klik.map(k => pressAt(frame, k)));
  const layer = (src: string, box: {x: number; y: number; w: number; h: number}, opacity = 1) => (
    <Img key={src} src={staticFile(src)} style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, opacity}}/>
  );
  const full = {x: 0, y: 0, w: rekaman.size.width, h: rekaman.size.height};
  // Tiap langkah rekaman larut ke langkah berikutnya, dan yang sudah selesai tetap ada di bawah layar baru sampai tertutup.
  const playing = (which: (s: Play) => boolean) => plays.filter(s => which(s) && f >= s.at && f < s.to + 8).flatMap(s => {
    const {box, frames} = rekaman.seqs[s.seq], len = Math.min(8, s.per);
    const i = Math.min(frames.length - 1, Math.floor((f - s.at) / s.per)), t = fade(f, s.at + i * s.per - 1, i ? len : 8);
    return [i > 0 && t < 1 && layer(frames[i - 1], box), layer(frames[i], box, t)];
  });
  return (
    <div style={{position: 'absolute', left: V.x, top: V.y, width: V.w, height: V.h, borderRadius: 36, overflow: 'hidden', background: '#edefed', transform: `perspective(3200px) rotateY(${putar}deg) rotateX(${angguk}deg)`}}>
      {bar && (
        <div style={{position: 'absolute', inset: '0 0 auto', height: barH, background: WHITE, display: 'flex', alignItems: 'center', gap: 14, padding: '0 30px', zIndex: 2, borderBottom: '1px solid #e6ebe7', boxSizing: 'border-box'}}>
          {[0, 1, 2].map(i => <div key={i} style={{width: 18, height: 18, borderRadius: 18, background: '#c3cdc7'}}/>)}
          <div style={{marginLeft: 24, flex: 1, height: 44, borderRadius: 22, background: '#f5f7f5', display: 'flex', alignItems: 'center', padding: '0 24px'}}><Text theme={THEME} size={26} color={THEME.color.muted}>{bar}</Text></div>
        </div>
      )}
      <div style={{position: 'absolute', left: 0, right: 0, top: barH, bottom: 0, overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: full.w, height: full.h, transformOrigin: '0 0',
          transform: `translate(${V.w / 2 - c.x * c.z}px, ${(V.h - barH) / 2 - c.y * c.z}px) scale(${c.z}) rotate(0.01deg)`}}>
          {now > 0 && f < shots[now][1] + 8 && layer(rekaman.shots[shots[now - 1][0]], full)}
          {playing(s => s.at < shots[now][1])}
          {layer(rekaman.shots[shots[now][0]], full, now > 0 ? fade(f, shots[now][1] - 1, 8) : 1)}
          {playing(s => s.at >= shots[now][1])}
          {klik.map(k => {
            const at = pointerAt(k, stops!, 36), t = ramp(frame, [k, k + 24], [0, 1], settle);
            return t > 0 && t < 1 ? <div key={k} style={{position: 'absolute', left: at.x - 34, top: at.y - 34, width: 68, height: 68, borderRadius: 68, border: `4px solid ${DEEP}`, boxSizing: 'border-box', opacity: 1 - t, transform: `scale(${0.3 + 0.7 * t})`}}/> : null;
          })}
          {p && over?.(p)}
          {p && <div style={{position: 'absolute', left: p.x, top: p.y, transform: 'scale(.8)', transformOrigin: '0 0'}}><Pointer theme={THEME} x={0} y={0} press={press}/></div>}
        </div>
      </div>
    </div>
  );
}

function Teks({frame, list, dark}: {frame: number; list: Line[]; dark?: boolean}) {
  return (
    <>
      {list.map(c => {
        const p = pop(frame, c.from), out = fade(frame, c.to, 10);
        return (
          <div key={c.text}>
            {c.step && (
              <div style={{position: 'absolute', left: 96, top: 72, width: 88, height: 88, borderRadius: 28, background: dark ? GREEN : DEEP, color: dark ? INK : WHITE, display: 'grid', placeItems: 'center',
                opacity: Math.min(fade(frame, c.from, 6), 1 - out), transform: `scale(${0.4 + 0.6 * p}) rotate(${(1 - p) * -30}deg)`}}>
                <span style={{fontFamily: stack(THEME.font.display), fontWeight: 700, fontSize: 56, lineHeight: 1}}>{c.step}</span>
              </div>
            )}
            <Lines theme={THEME} lines={[c.text]} from={c.from} to={c.to} frame={frame} x={c.step ? 212 : 96} y={70} color={dark ? WHITE : INK}/>
          </div>
        );
      })}
    </>
  );
}

const out = (name: BoxName, at: number): Stop => ({x: mid(name).x + 320, y: 900, at});
const enter = (at: number): Stop => ({x: 760, y: 860, at});
const PANEL = {x: 1010, y: 335};

const Hasil = ({frame}: {frame: number}) => {
  const [gk, gkp] = KETIK.gayo, [gj, gjp] = JAWAB.gayo;
  return (
    <>
      <Layar frame={frame} bar="kopisinarpagi.contoh" shots={[['tokoBuka', -999], ['gayoCari', KLIK.kirimGayo + 6], ['gayoSelesai', gj + gjp * 11]]}
        plays={[{seq: 'gayoKetik', at: gk, per: gkp, to: KLIK.kirimGayo + 6}, {seq: 'gayoJawab', at: gj, per: gjp, to: gj + gjp * 11 + 8}]}
        cam={[{at: -40, x: 1010, y: 424, z: 1.36}, {at: b(2.4), x: 1040, y: 520, z: 1.9}, {at: b(4.8), x: 1060, y: 265, z: 2.05}, {at: b(10.6), x: 640, y: 366, z: 1.35}]}
        klik={[KLIK.kirimGayo]} stops={[{x: 1080, y: 760, at: -60}, {x: 1232, y: 676, at: b(2.6)}, {x: 1232, y: 676, at: b(3.8)}, {x: 1180, y: 860, at: b(5.4)}]}/>
      <Teks frame={frame} list={CAPTIONS.hasil} dark/>
    </>
  );
};
const Project = ({frame}: {frame: number}) => {
  const a = mid('projectBaru'), z = mid('buatProject'), [k, per] = KETIK.project;
  return (
    <>
      <Layar frame={frame} shots={[['awal', 0], ['dialog', KLIK.projectBaru + 5], ['fileKosong', KLIK.buatProject + 8]]}
        plays={[{seq: 'namaProject', at: k, per, to: KLIK.buatProject + 8}]}
        cam={[{at: b(12), x: 700, y: 300, z: 1.45}, {at: b(16), x: 640, y: 400, z: 2.5}, {at: b(22.4), x: 700, y: 260, z: 1.5}]}
        klik={[KLIK.projectBaru, KLIK.buatProject]} stops={[enter(b(12)), {...a, at: b(14.2)}, {...a, at: b(15)}, {x: 900, y: 650, at: b(16.2)}, {x: 900, y: 650, at: b(19)}, {...z, at: b(20.2)}, {...z, at: b(21)}, {x: 800, y: 500, at: b(23)}]}/>
      <Teks frame={frame} list={CAPTIONS.project}/>
    </>
  );
};
const NAMA = ['faq.md', 'katalog.md', 'pengiriman-dan-retur.md'];
const File = ({frame}: {frame: number}) => (
  <>
    <Layar frame={frame} shots={[['fileKosong', 0], ['fileDitarik', b(26.8)], ['fileSiap', SIAP]]}
      plays={[{seq: 'unggah', at: KLIK.lepas + 4, per: 32, to: SIAP + 8}]}
      cam={[{at: b(24), x: 760, y: 330, z: 1.4}, {at: b(27.4), x: 780, y: 290, z: 1.6}, {at: b(34), x: 778, y: 440, z: 1.7}]}
      stops={[{x: 420, y: 980, at: b(24)}, {x: 780, y: 330, at: b(27.4)}, {x: 780, y: 330, at: b(28.6)}, {x: 1180, y: 900, at: b(31)}]}
      over={p => NAMA.map((name, i) => {
        const go = ramp(frame, [KLIK.lepas, KLIK.lepas + 14], [0, 1], settle);
        const sway = Math.sin(frame / 9 + i) * 1.6;
        return go < 1 && (
          <div key={name} style={{position: 'absolute', left: p.x - 30 + i * 16, top: p.y + 24 + i * 40, height: 50, padding: '0 18px 0 12px', borderRadius: 14, background: WHITE, border: '1px solid #c3cdc7', display: 'flex', alignItems: 'center', gap: 10, color: DEEP,
            opacity: 1 - go, transform: `rotate(${-3 + i * 3 + sway}deg) scale(${1 - go * 0.4})`}}>
            <FileText width={26} height={26}/><Text theme={THEME} size={17} weight={500} color={INK}>{name}</Text>
          </div>
        );
      })}/>
    <Teks frame={frame} list={CAPTIONS.file} dark/>
  </>
);
const Persona = ({frame}: {frame: number}) => {
  const [n, np] = KETIK.nama, [r, rp] = KETIK.peran;
  const nama = mid('namaBot', 0.3), peran = mid('peran', 0.4, 0.6), model = mid('model', 0.35), pilih = mid('modelPilih', 0.6), simpan = mid('simpan');
  return (
    <>
      <Layar frame={frame} shots={[['persona', 0], ['personaIsi', r + 52 * rp], ['modelBuka', KLIK.model + 5], ['personaIsi', KLIK.pilih + 6], ['personaSimpan', KLIK.simpan + 10]]}
        plays={[{seq: 'ketikNama', at: n, per: np, to: r}, {seq: 'ketikPeran', at: r, per: rp, to: r + 52 * rp + 8}]}
        cam={[{at: b(38), x: 700, y: 380, z: 1.45}, {at: b(41), x: 660, y: 360, z: 2.05}, {at: b(48), x: 600, y: 420, z: 1.75}, {at: b(53.4), x: 860, y: 560, z: 1.6}]}
        klik={[KLIK.nama, KLIK.peran, KLIK.model, KLIK.pilih, KLIK.simpan]}
        stops={[enter(b(38)), {...nama, at: b(39.7)}, {...nama, at: b(40.4)}, {...peran, at: b(41.8)}, {...peran, at: b(43)}, {x: 900, y: 520, at: b(44.4)}, {x: 900, y: 520, at: b(47)}, {...model, at: b(48.3)}, {...model, at: b(49.2)}, {...pilih, at: b(51)}, {...pilih, at: b(51.8)}, {...simpan, at: b(53.1)}, {...simpan, at: b(54)}, out('simpan', b(55.4))]}/>
      <Teks frame={frame} list={CAPTIONS.persona}/>
    </>
  );
};
const Coba = ({frame}: {frame: number}) => {
  const [jk, jkp] = KETIK.jam, [ck, ckp] = KETIK.cabang, [jj, jjp] = JAWAB.jam, [cj, cjp] = JAWAB.cabang;
  const jamDone = jj + jjp * rekaman.seqs.jamJawab.frames.length, cabDone = cj + cjp * rekaman.seqs.cabangJawab.frames.length;
  const kirim = mid('kirim');
  return (
    <>
      <Layar frame={frame} shots={[['playground', 0], ['jamCari', KLIK.kirimJam + 5], ['jamSelesai', jamDone], ['cabangCari', KLIK.kirimCabang + 5], ['cabangSelesai', cabDone]]}
        plays={[{seq: 'jamKetik', at: jk, per: jkp, to: KLIK.kirimJam + 5}, {seq: 'jamJawab', at: jj, per: jjp, to: jamDone + 8}, {seq: 'cabangKetik', at: ck, per: ckp, to: KLIK.kirimCabang + 5}, {seq: 'cabangJawab', at: cj, per: cjp, to: cabDone + 8}]}
        cam={[{at: b(56), x: 780, y: 560, z: 1.6}, {at: b(60.8), x: 780, y: 420, z: 1.75}, {at: b(64), x: 778, y: 440, z: 1.72}, {at: b(68.4), x: 778, y: 560, z: 1.6}, {at: b(73.6), x: 778, y: 540, z: 1.66}]}
        klik={[KLIK.kirimJam, KLIK.kirimCabang]}
        stops={[{x: 980, y: 860, at: b(56)}, {...kirim, at: b(59.1)}, {...kirim, at: b(60)}, {x: 1060, y: 880, at: b(61.6)}, {x: 1060, y: 880, at: b(68)}, {...kirim, at: b(69.7)}, {...kirim, at: b(70.6)}, {x: 1060, y: 880, at: b(72.2)}]}/>
      <Teks frame={frame} list={CAPTIONS.coba} dark/>
    </>
  );
};
const Pasang = ({frame}: {frame: number}) => {
  const [d, dp] = KETIK.domain, domain = mid('domain', 0.4), salin = mid('salin'), kode = mid('buatKode');
  const tambah = {x: 450, y: 618};
  return (
    <>
      <Layar frame={frame} shots={[['pasang', 0], ['pasangDomain', KLIK.tambah + 6], ['pasangSebelum', b(86)], ['pasangKode', KLIK.buatKode + 6]]}
        plays={[{seq: 'ketikDomain', at: d, per: dp, to: KLIK.tambah + 6}]}
        cam={[{at: b(78), x: 760, y: 400, z: 1.4}, {at: b(80.4), x: 600, y: 500, z: 2.1}, {at: b(86.2), x: 620, y: 520, z: 1.7}, {at: b(89.4), x: 600, y: 580, z: 2.2}]}
        klik={[KLIK.domain, KLIK.tambah, KLIK.buatKode, KLIK.salin]}
        stops={[enter(b(78)), {...domain, at: b(79.3)}, {...domain, at: b(80)}, {x: 760, y: 640, at: b(81.4)}, {x: 760, y: 640, at: b(82)}, {...tambah, at: b(83.3)}, {...tambah, at: b(84.2)}, {...kode, at: b(86.6)}, {...kode, at: b(87.6)}, {...salin, at: b(90)}, {...salin, at: b(91.2)}, {x: 900, y: 900, at: b(93)}]}/>
      <Teks frame={frame} list={CAPTIONS.pasang}/>
    </>
  );
};
const Website = ({frame}: {frame: number}) => {
  const ikon = mid('ikonChat');
  return (
    <>
      <Layar frame={frame} bar="kopisinarpagi.contoh" shots={[['toko', 0], ['tokoBuka', KLIK.ikon + 5]]}
        cam={[{at: b(94), x: 640, y: 380, z: 1.36}, {at: b(97.4), x: 760, y: 520, z: 1.42}, {at: b(101), ...PANEL, z: 1.48}]}
        klik={[KLIK.ikon]} stops={[{x: 620, y: 900, at: b(94.6)}, {...ikon, at: b(97.6)}, {...ikon, at: b(98.8)}, {x: 860, y: 640, at: b(101)}, {x: 820, y: 660, at: b(103.5)}]}/>
      <Teks frame={frame} list={CAPTIONS.website} dark/>
    </>
  );
};
const Rekap = ({frame}: {frame: number}) => (
  <>
    <Layar frame={frame} shots={[['percakapan', 0], ['ringkasan', b(108)]]}
      cam={[{at: b(104), x: 700, y: 300, z: 1.45}, {at: b(106.4), x: 778, y: 330, z: 1.72}, {at: b(109.4), x: 780, y: 380, z: 1.5}]}/>
    <Teks frame={frame} list={CAPTIONS.rekap}/>
  </>
);

/** Akhir: pertanyaan dari adegan pertama kembali, kali ini dijawab folder di logo. */
function Akhir({frame}: {frame: number}) {
  const p = pop(frame, AKHIR.logo, 40), bob = Math.sin((frame - END) / 13) * 8, t = pop(frame, AKHIR.tombol, 34);
  const k = frame - KLIK.tombol, press = k <= 0 || k >= 24 ? 0 : Math.sin((k / 24) * Math.PI);
  const q = pop(frame, b(113.4)), a = pop(frame, b(115.6));
  const chat = (right: boolean, text: string, at: number, s: number): ReactNode => (
    <div style={{position: 'absolute', [right ? 'left' : 'right']: 1240, top: right ? 230 : 330, height: 88, padding: '0 36px', borderRadius: 32, [right ? 'borderBottomLeftRadius' : 'borderBottomRightRadius']: 10, background: right ? WHITE : THEME.color.dark.well, display: 'grid', placeItems: 'center',
      opacity: fade(frame, at, 5), transform: `translateY(${bob * 0.6}px) scale(${0.8 + 0.2 * s})`, transformOrigin: right ? '0 100%' : '100% 100%'}}>
      <Text theme={THEME} size={36} color={right ? INK : WHITE}>{text}</Text>
    </div>
  );
  return (
    <AbsoluteFill>
      {chat(false, 'Arabika Gayo 1 kilo berapa?', b(113.4), q)}
      {chat(true, 'Rp320.000, Kak', b(115.6), a)}
      <svg width={430} height={430} viewBox="0 0 512 512" style={{position: 'absolute', left: (W - 430) / 2, top: 110, overflow: 'visible', transform: `translateY(${bob}px) scale(${0.6 + 0.4 * p}) rotate(${(1 - p) * -14 + Math.sin((frame - END) / 26) * 2}deg)`, transformOrigin: '50% 70%'}}>
        <rect x={160} y={58} width={222} height={160} rx={28} fill={WHITE}/>
        <path d="M206 104h130" stroke={DEEP} strokeWidth={18} strokeLinecap="round"/>
        <Face eyes={blink(frame, [b(113), b(116.4), b(118.6)])} look={[-14 * fade(frame, b(113.4), 14) + 28 * fade(frame, b(115.6), 14), 0]}/>
      </svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 580, display: 'flex', justifyContent: 'center', fontFamily: stack(THEME.font.display), fontWeight: 700, fontSize: 200, lineHeight: 1, letterSpacing: '-0.035em', color: WHITE}}>
        {[...'Knobase'].map((c, i) => {
          const at = END + 8 + i * 3;
          return <span key={i} style={{opacity: fade(frame, at, 6), transform: `translateY(${ramp(frame, [at, at + 26], [90, 0], settle)}px)`, display: 'inline-block'}}>{c}</span>;
        })}
      </div>
      <div style={{position: 'absolute', left: (W - 620) / 2, top: 846, width: 620, height: 116, borderRadius: 36, background: GREEN, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, color: INK,
        opacity: fade(frame, AKHIR.tombol, 6), transform: `translateY(${(1 - t) * 80}px) scale(${1 - 0.06 * press + Math.sin(frame / 10) * 0.006})`}}>
        <Text theme={THEME} size={50} weight={700} color={INK}>Buat chatbot gratis</Text>
        <Send width={42} height={42} style={{transform: `translate(${press * 12}px, ${-press * 12}px)`}}/>
      </div>
    </AbsoluteFill>
  );
}

const DRAW = {hasil: Hasil, project: Project, file: File, persona: Persona, coba: Coba, pasang: Pasang, website: Website, rekap: Rekap, akhir: Akhir};
const scenes: Scene[] = (Object.keys(DRAW) as (keyof typeof DRAW)[]).map((name, i, all) => {
  const Draw = DRAW[name];
  return {name, from: SCENES[name][0], to: SCENES[name][1], dark: i % 2 === 0, draw: f => <Draw frame={f}/>, whipIn: i > 0, whipOut: i < all.length - 1};
});

const Demo = () => {
  useThemeFonts(THEME);
  return (
    <AbsoluteFill style={{background: INK}}>
      <style>{'*{transition:none!important;animation:none!important}'}</style>
      <Scenes theme={THEME} scenes={scenes}/>
      <Soundtrack name="demo" sfx={SFX}/>
    </AbsoluteFill>
  );
};
export const DEMO = {id: 'demo', component: Demo, durationInFrames: FRAMES, fps: THEME.frame.fps, width: W, height: H};
