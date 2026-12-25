import type {ReactNode} from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {CircleCheck, CircleHelp, FileText, Send} from '../../../apps/web/src/components/icons';
import {blink, brand, DEEP, Dots, Face, fade, GREEN, INK, Lines, Mark, pop, settle, Stream, Text, WHITE} from '../brand';
import {useThemeFonts} from '../kit/fonts';
import {bezier, LINEAR, Push, ramp} from '../kit/motion';
import {type Scene, Scenes} from '../kit/shot';
import {Soundtrack} from '../kit/soundtrack';
import {stack} from '../kit/theme';
import {SFX} from './audio/cues.mjs';
import {AKHIR, ANGKAT, b, CAPTIONS, DROP, END, FRAMES, MASUK, MATA, REKAP, SCENES, STABILO, TANYA} from './timing';

export const THEME = brand({w: 1080, h: 1920}, 92);
const {w: W, h: H} = THEME.frame;
const D = THEME.color.dark, L = THEME.color;
const glide = bezier(THEME.motion.ease.glide), exit = bezier([0.6, 0, 1, 0.6]);
/** Tepi kiri teks besar, dan tingginya: di bawah tombol aplikasi, di atas gambar. */
const X = 76, Y = 210;
const clock = (minutes: number) => {
  const t = Math.floor(minutes) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}.${String(t % 60).padStart(2, '0')}`;
};

// Layar chat, dipakai di malam pembuka dan saat bot sudah membalas.
const CHAT = {x: 60, y: 500, w: 960, h: 1140, head: 170, foot: 130};
function Phone({frame, time, avatar, name, note, noteColor, children, scroll = 0}: {
  frame: number; time: string; avatar: ReactNode; name: string; note: string; noteColor: string; children: ReactNode; scroll?: number;
}) {
  return (
    <div style={{position: 'absolute', left: CHAT.x, top: CHAT.y, width: CHAT.w, height: CHAT.h, borderRadius: 64, background: WHITE, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: `${CHAT.head}px 0 ${CHAT.foot}px`, overflow: 'hidden'}}>
        <div style={{position: 'absolute', inset: 0, transform: `translateY(${-scroll}px)`}}>{children}</div>
      </div>
      <div style={{position: 'absolute', inset: '0 0 auto', height: CHAT.head, display: 'flex', alignItems: 'center', gap: 26, padding: '0 44px', background: WHITE, borderBottom: `2px solid ${L.hair}`}}>
        {avatar}
        <div style={{flex: 1}}>
          <Text theme={THEME} size={44} weight={700} color={INK}>{name}</Text>
          <Text theme={THEME} size={30} color={noteColor}>{note}</Text>
        </div>
        <Text theme={THEME} size={60} weight={600} color={INK} style={{fontVariantNumeric: 'tabular-nums'}}>{time}</Text>
      </div>
      <div style={{position: 'absolute', inset: 'auto 0 0', height: CHAT.foot, display: 'flex', alignItems: 'center', gap: 20, padding: '0 36px', background: WHITE, borderTop: `2px solid ${L.hair}`, boxSizing: 'border-box'}}>
        <div style={{flex: 1, height: 84, borderRadius: 28, border: `3px solid ${L.faint}`, display: 'flex', alignItems: 'center', padding: '0 30px', boxSizing: 'border-box'}}>
          <div style={{width: 4, height: 42, marginRight: 10, background: DEEP, opacity: 0.5 + 0.5 * Math.cos(frame / 8)}}/>
          <Text theme={THEME} size={38} color={L.muted}>Tulis pesan</Text>
        </div>
        <div style={{width: 84, height: 84, borderRadius: 28, background: GREEN, display: 'grid', placeItems: 'center', color: INK}}><Send width={44} height={44}/></div>
      </div>
    </div>
  );
}

const FONT = 51, ROW = 67, PAD = 32;
const heightOf = (lines: number) => lines * ROW + PAD * 2;
function Bubble({frame, at, y, lines, mine, width, children}: {frame: number; at: number; y: number; lines: number; mine?: boolean; width: number; children: ReactNode}) {
  const p = pop(frame, at);
  if (frame < at) return null;
  return (
    <div style={{position: 'absolute', top: y, [mine ? 'right' : 'left']: 40, width, height: heightOf(lines), padding: `${PAD}px 40px`, borderRadius: 40,
      [mine ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 12, background: mine ? GREEN : '#eef5ef', color: INK, fontFamily: stack(THEME.font.text), fontSize: FONT, lineHeight: `${ROW}px`,
      letterSpacing: '-0.01em', whiteSpace: 'nowrap', opacity: fade(frame, at, 5), transform: `translateY(${(1 - p) * 60}px) scale(${0.86 + 0.14 * p})`, transformOrigin: mine ? '100% 100%' : '0% 100%'}}>{children}</div>
  );
}
const Stamp = ({frame, at, y, text}: {frame: number; at: number; y: number; text: string}) => (
  <Text theme={THEME} size={32} color={L.muted} style={{position: 'absolute', right: 52, top: y, opacity: fade(frame, at + 10)}}>{text}</Text>
);
const shopAvatar = (
  <div style={{width: 104, height: 104, borderRadius: 104, background: L.paper, display: 'grid', placeItems: 'center', overflow: 'hidden'}}>
    <Img src={staticFile('iklan/kedai.webp')} style={{height: 92}}/>
  </div>
);

function Malam({frame}: {frame: number}) {
  const push = ramp(frame, [-40, b(13)], [1, 1.08], LINEAR);
  // Jam di pojok sampai di waktu pesan tepat saat pesannya masuk.
  const time = 1421 + ramp(frame, [b(0.5), MASUK[1]], [0, 11]) + ramp(frame, [MASUK[1], MASUK[2]], [0, 18]) + ramp(frame, [MASUK[2], MASUK[3]], [0, 16]);
  // Pesan lama naik saat pesan baru masuk.
  const scroll = ramp(frame, [MASUK[3] - 4, MASUK[3] + 22], [0, 196], settle);
  const pesan = [
    {text: 'Hari Minggu buka jam berapa?', w: 800, time: '23.41'}, {text: 'Halo Kak?', w: 330, time: '23.52'},
    {text: 'Masih buka nggak ya', w: 580, time: '00.10'}, {text: 'Ya sudah, saya cari tempat lain', w: 800, time: '00.26'},
  ];
  return (
    <AbsoluteFill>
      <Push scale={push} max={1.08} origin={[W * 0.5, 760]} style={{translate: `0 ${ramp(frame, [0, b(13)], [100, 0])}px`}}>
        <Phone frame={frame} time={clock(time)} avatar={shopAvatar} name="Kopi Sinar Pagi" note="Terakhir aktif pukul 21.00" noteColor={L.muted} scroll={scroll}>
          {pesan.map((m, i) => (
            <div key={m.text}>
              <Bubble frame={frame} at={MASUK[i]} y={50 + i * 246} lines={1} mine width={m.w}>{m.text}</Bubble>
              <Stamp frame={frame} at={MASUK[i]} y={50 + i * 246 + heightOf(1) + 12} text={`${m.time}  Belum dibalas`}/>
            </div>
          ))}
        </Phone>
      </Push>
      {CAPTIONS.malam.map(c => <Lines key={c.lines[0]} theme={THEME} {...c} frame={frame} x={X} y={Y} color={D.ink}/>)}
    </AbsoluteFill>
  );
}

const PAPER = {w: 800, h: 980};
const ISI: [string, string[]][] = [
  ['Jam buka kedai', ['Senin sampai Jumat  07.00 sampai 21.00', 'Sabtu dan Minggu  08.00 sampai 23.00']],
  ['Pembayaran', ['Tunai, QRIS, dan kartu debit', 'Kartu kredit minimal Rp50.000']],
  ['Hewan peliharaan', ['Boleh di area teras, pakai tali']],
  ['Parkir', ['Gratis dua jam dengan struk']],
];
function Lembar({frame}: {frame: number}) {
  const sweep = ramp(frame, STABILO, [0, 1], glide);
  return (
    <div style={{width: PAPER.w, height: PAPER.h, background: WHITE, borderRadius: 40, padding: '54px 56px', boxSizing: 'border-box'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, marginBottom: 34, color: DEEP}}>
        <FileText width={52} height={52}/><Text theme={THEME} size={38} weight={600} color={L.muted}>faq.md</Text>
      </div>
      {ISI.map(([title, rows], i) => (
        <div key={title} style={{marginBottom: 32}}>
          <Text theme={THEME} size={46} weight={700} color={INK} style={{marginBottom: 6}}>{title}</Text>
          {rows.map((row, j) => {
            const hit = i === 0 && j === 1;
            return (
              <div key={row} style={{position: 'relative', height: 54}}>
                {hit && <div style={{position: 'absolute', left: -12, top: 1, height: 54, borderRadius: 12, width: 712 * sweep, background: GREEN}}/>}
                <Text theme={THEME} size={36} color={hit ? INK : L.muted} weight={hit ? 500 : 400} style={{position: 'relative', lineHeight: '54px'}}>{row}</Text>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Folder besar: satu satuan gambar logo = FS piksel. */
const FS = 1.72, FX = (W - 512 * FS) / 2, FY = 790;
function File({frame}: {frame: number}) {
  const close = ramp(frame, [b(13), ANGKAT], [1.0, 1.12], glide);
  const rise = ramp(frame, [ANGKAT - 6, ANGKAT + 18], [1000, 0], settle);
  // Lembar terangkat sedikit, lalu jatuh ke dalam folder.
  const lift = ramp(frame, [ANGKAT - 8, ANGKAT + 10], [0, 1], settle), fall = ramp(frame, [ANGKAT + 12, DROP], [0, 1], exit);
  const small = 1 - 0.5 * lift - 0.05 * fall;
  const hit = pop(frame, DROP, 40), squash = (1 - hit) * 0.16 * ramp(frame, [DROP - 3, DROP + 5], [0, 1], glide);
  const eyes = ramp(frame, [MATA, MATA + 16], [0, 1], glide) * blink(frame, [b(19.7), b(20.9)]);
  const tail = pop(frame, b(17.6), 30), smile = ramp(frame, [b(19), b(19.6)], [0, 1], settle);
  const bob = frame > MATA ? Math.sin((frame - MATA) / 11) * 9 * ramp(frame, [MATA, MATA + 30], [0, 1]) : 0;
  const look: [number, number] = [ramp(frame, [b(19), b(19.5)], [0, 16], glide) - ramp(frame, [b(20.2), b(20.7)], [0, 32], glide), 0];
  const cam = ramp(frame, [DROP, b(22)], [1, 1.1], LINEAR);
  const paperY = 520 + 40 * (1 - ramp(frame, [b(13), b(14)], [0, 1], settle)) - 20 * lift + 425 * fall;
  const back = `translate(${FX}px, ${FY + rise}px)`;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: `scale(${cam})`, transformOrigin: `50% ${FY + 480}px`}}>
        <AbsoluteFill style={{transform: `translateY(${bob}px)`}}>
          <AbsoluteFill style={{transform: `scale(${1 + squash}, ${1 - squash})`, transformOrigin: `50% ${FY + 410 * FS}px`}}>
            <svg width={512 * FS} height={512 * FS} viewBox="0 0 512 512" style={{position: 'absolute', transform: back, overflow: 'visible'}}>
              <rect x={64} y={104} width={384} height={260} rx={52} fill={DEEP}/>
            </svg>
            <div style={{position: 'absolute', left: (W - PAPER.w) / 2, top: 0, width: PAPER.w, height: PAPER.h, transformOrigin: '50% 0%', transform: `translateY(${paperY}px) rotate(${-4 * lift + 4 * fall}deg) scale(${small})`}}>
              <Push scale={close} max={1.12} origin={[PAPER.w / 2, 260]}><Lembar frame={frame}/></Push>
            </div>
            <svg width={512 * FS} height={512 * FS} viewBox="0 0 512 512" style={{position: 'absolute', transform: back, overflow: 'visible'}}>
              <Face tail={tail} eyes={eyes} smile={smile} look={look}/>
            </svg>
          </AbsoluteFill>
        </AbsoluteFill>
      </AbsoluteFill>
      {CAPTIONS.file.map(c => <Lines key={c.lines[0]} theme={THEME} {...c} frame={frame} x={X} y={Y}/>)}
    </AbsoluteFill>
  );
}

const JAWAB = [
  {q: 'Hari Minggu buka jam berapa?', qw: 800, a: ['Kak, hari Minggu kedai', 'buka pukul 08.00 sampai', '23.00.'], aw: 700, src: 'faq.md, Jam buka kedai'},
  {q: 'Bisa bayar pakai QRIS?', qw: 650, a: ['Bisa, Kak. Kami terima', 'tunai, QRIS, dan debit.'], aw: 660, src: 'faq.md, Pembayaran'},
  {q: 'Ada cabang di Jakarta?', qw: 640, a: ['Maaf Kak, saya belum', 'menemukan jawabannya.', 'WhatsApp 0812-0000-1234'], aw: 740, src: ''},
];
/** Tinggi tiap tanya jawab menentukan letak yang berikutnya. */
const TOP = JAWAB.reduce<number[]>((y, m, i) => [...y, y[i] + heightOf(1) + 26 + heightOf(m.a.length) + 18 + 84 + 56], [44]);
function Dibalas({frame}: {frame: number}) {
  const push = ramp(frame, [b(22), b(35)], [1.0, 1.1], LINEAR);
  const scroll = ramp(frame, [TANYA[1].q - 10, TANYA[1].q + 24], [0, TOP[1] - 330], glide) + ramp(frame, [TANYA[2].q - 10, TANYA[2].q + 24], [0, TOP[2] - TOP[1] + 130], glide);
  return (
    <AbsoluteFill>
      <Push scale={push} max={1.1} origin={[W * 0.5, 900]} style={{translate: `0 ${ramp(frame, [b(22), b(35)], [95, 10])}px`}}>
        <Phone frame={frame} time={clock(1421 + ramp(frame, [b(23), b(31)], [0, 45]))} avatar={<Mark size={104} eyes={blink(frame, [b(24), b(28), b(31), b(33)])}/>} name="Sari" note="Kopi Sinar Pagi" noteColor={L.muted} scroll={scroll}>
          {JAWAB.map((m, i) => {
            const t = TANYA[i], y = TOP[i], ay = y + heightOf(1) + 26, h = heightOf(m.a.length);
            const grow = ramp(frame, [t.a - 6, t.a + 14], [0, 1], settle);
            return (
              <div key={m.q}>
                <Bubble frame={frame} at={t.q} y={y} lines={1} mine width={m.qw}>{m.q}</Bubble>
                {frame >= t.ketik && (
                  <div style={{position: 'absolute', left: 40, top: ay, width: 170 + (m.aw - 170) * grow, height: heightOf(1) + (h - heightOf(1)) * grow, borderRadius: 40, borderBottomLeftRadius: 12, background: '#eef5ef', overflow: 'hidden',
                    opacity: fade(frame, t.ketik, 5), transform: `scale(${0.86 + 0.14 * pop(frame, t.ketik)})`, transformOrigin: '0 100%'}}>
                    <div style={{position: 'absolute', left: 50, top: 0, height: heightOf(1), opacity: 1 - fade(frame, t.a - 6, 6)}}><Dots frame={frame} color={L.muted}/></div>
                    <div style={{position: 'absolute', left: 40, top: PAD, fontFamily: stack(THEME.font.text), fontSize: FONT, lineHeight: `${ROW}px`, letterSpacing: '-0.01em', color: INK, whiteSpace: 'nowrap'}}>
                      <Stream lines={m.a} frame={frame} at={t.a} per={5}/>
                    </div>
                  </div>
                )}
                {m.src && frame >= t.sumber && (
                  <div style={{position: 'absolute', left: 40, top: ay + h + 18, height: 84, padding: '0 32px 0 22px', borderRadius: 26, background: DEEP, color: WHITE, display: 'flex', alignItems: 'center', gap: 14,
                    opacity: fade(frame, t.sumber, 5), transform: `scale(${0.7 + 0.3 * pop(frame, t.sumber)})`, transformOrigin: '0 0'}}>
                    <FileText width={48} height={48}/><Text theme={THEME} size={40} weight={500} color={WHITE}>{m.src}</Text>
                  </div>
                )}
              </div>
            );
          })}
        </Phone>
      </Push>
      {CAPTIONS.dibalas.map(c => <Lines key={c.lines[0]} theme={THEME} {...c} frame={frame} x={X} y={Y} color={D.ink}/>)}
    </AbsoluteFill>
  );
}

const REKAPNYA = [
  {q: 'Hari Minggu buka jam berapa?', s: 'Dijawab bot, 23.41', ok: true},
  {q: 'Bisa bayar pakai QRIS?', s: 'Dijawab bot, 23.58', ok: true},
  {q: 'Ada cabang di Jakarta?', s: 'Belum ada di file', ok: false},
];
function Pagi({frame}: {frame: number}) {
  const cam = ramp(frame, [b(35), END], [1, 1.08], LINEAR);
  const naik = ramp(frame, [b(35), b(36.4)], [260, 0], settle);
  return (
    <AbsoluteFill>
      <Img src={staticFile('iklan/orang.webp')} style={{position: 'absolute', left: 210, top: 1010, width: 760, transform: `translateY(${naik}px) scale(${cam}) rotate(${Math.sin(frame / 22) * 0.8}deg)`, transformOrigin: '50% 90%'}}/>
      <Push scale={cam} max={1.08} origin={[W / 2, 700]}>
        {REKAPNYA.map((r, i) => {
          const p = pop(frame, REKAP[i], 30), Icon = r.ok ? CircleCheck : CircleHelp;
          const tick = pop(frame, REKAP[i] + 14, 24);
          return (
            <div key={r.q} style={{position: 'absolute', left: 76, top: 480 + i * 186, width: W - 152, height: 166, borderRadius: 40, background: WHITE, display: 'flex', alignItems: 'center', gap: 30, padding: '0 40px', boxSizing: 'border-box',
              opacity: fade(frame, REKAP[i], 6), transform: `translateX(${(1 - p) * 320}px) rotate(${(1 - p) * 5}deg)`}}>
              <Icon width={84} height={84} style={{color: r.ok ? DEEP : '#7d4a00', transform: `scale(${tick})`, flex: 'none'}}/>
              <div>
                <Text theme={THEME} size={44} weight={600} color={INK}>{r.q}</Text>
                <Text theme={THEME} size={34} color={r.ok ? L.muted : '#7d4a00'}>{r.s}</Text>
              </div>
            </div>
          );
        })}
      </Push>
      {CAPTIONS.pagi.map(c => <Lines key={c.lines[0]} theme={THEME} {...c} frame={frame} x={X} y={Y}/>)}
    </AbsoluteFill>
  );
}

function Akhir({frame}: {frame: number}) {
  const p = pop(frame, AKHIR.logo, 40);
  const bob = Math.sin((frame - END) / 13) * 10;
  const q = pop(frame, AKHIR.tanya), a = pop(frame, AKHIR.jawab), t = pop(frame, AKHIR.tombol, 34);
  const k = frame - AKHIR.tekan, press = k <= 0 || k >= 24 ? 0 : Math.sin((k / 24) * Math.PI);
  const nod = ramp(frame, [AKHIR.jawab, AKHIR.jawab + 10], [0, 1], settle) - ramp(frame, [AKHIR.jawab + 10, AKHIR.jawab + 30], [0, 1], settle);
  const kata = [...'Knobase'];
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', right: 76, top: 330, width: 660, height: 112, borderRadius: 40, borderBottomRightRadius: 12, background: D.well, display: 'grid', placeItems: 'center',
        opacity: fade(frame, AKHIR.tanya, 5), transform: `translateY(${bob * 0.5}px) scale(${0.8 + 0.2 * q})`, transformOrigin: '100% 100%'}}>
        <Text theme={THEME} size={42} color={WHITE}>Hari Minggu buka jam berapa?</Text>
      </div>
      <div style={{position: 'absolute', left: 76, top: 470, width: 700, height: 112, borderRadius: 40, borderBottomLeftRadius: 12, background: WHITE, display: 'grid', placeItems: 'center',
        opacity: fade(frame, AKHIR.jawab, 5), transform: `translateY(${bob * 0.7}px) scale(${0.8 + 0.2 * a})`, transformOrigin: '20% 100%'}}>
        <Text theme={THEME} size={42} color={INK}>Pukul 08.00 sampai 23.00, Kak</Text>
      </div>
      <svg width={620} height={620} viewBox="0 0 512 512" style={{position: 'absolute', left: (W - 620) / 2, top: 610, overflow: 'visible', transform: `translateY(${bob + nod * 26}px) scale(${0.6 + 0.4 * p}) rotate(${(1 - p) * -14 + Math.sin((frame - END) / 26) * 2}deg)`, transformOrigin: '50% 70%'}}>
        <rect x={160} y={58} width={222} height={160} rx={28} fill={WHITE}/>
        <path d="M206 104h130" stroke={DEEP} strokeWidth={18} strokeLinecap="round"/>
        <Face eyes={blink(frame, [b(42), b(44.6), b(46)])} look={[0, -14 * fade(frame, AKHIR.tanya, 12) + nod * 10]}/>
      </svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1210, display: 'flex', justifyContent: 'center', fontFamily: stack(THEME.font.display), fontWeight: 700, fontSize: 196, lineHeight: 1, letterSpacing: '-0.035em', color: WHITE}}>
        {kata.map((c, i) => {
          const at = END + 8 + i * 3, up = ramp(frame, [at, at + 26], [90, 0], settle);
          return <span key={i} style={{opacity: fade(frame, at, 6), transform: `translateY(${up}px)`, display: 'inline-block'}}>{c}</span>;
        })}
      </div>
      <div style={{position: 'absolute', left: (W - 700) / 2, top: 1450, width: 700, height: 136, borderRadius: 40, background: GREEN, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, color: INK,
        opacity: fade(frame, AKHIR.tombol, 6), transform: `translateY(${(1 - t) * 90}px) scale(${1 - 0.06 * press + Math.sin(frame / 10) * 0.006})`}}>
        <Text theme={THEME} size={56} weight={700} color={INK}>Buat chatbot gratis</Text>
        <Send width={46} height={46} style={{transform: `translate(${press * 12}px, ${-press * 12}px)`}}/>
      </div>
    </AbsoluteFill>
  );
}

const near = (f: number, at: number, len: number) => f >= at && f < at + len;
const scenes: Scene[] = [
  {name: 'Malam', from: SCENES.malam[0], to: SCENES.malam[1], dark: true, draw: f => <Malam frame={f}/>, whipIn: false},
  {name: 'File', from: SCENES.file[0], to: SCENES.file[1], draw: f => <File frame={f}/>, blur: f => (near(f, ANGKAT - 6, 40) ? 4 : 1)},
  {name: 'Dibalas', from: SCENES.dibalas[0], to: SCENES.dibalas[1], dark: true, draw: f => <Dibalas frame={f}/>},
  {name: 'Pagi', from: SCENES.pagi[0], to: SCENES.pagi[1], draw: f => <Pagi frame={f}/>},
  {name: 'Akhir', from: SCENES.akhir[0], to: SCENES.akhir[1], dark: true, draw: f => <Akhir frame={f}/>, whipOut: false},
];

const Iklan = () => {
  useThemeFonts(THEME);
  return (
    <AbsoluteFill style={{background: INK}}>
      <style>{'*{transition:none!important;animation:none!important}'}</style>
      <Scenes theme={THEME} scenes={scenes}/>
      <Soundtrack name="iklan" sfx={SFX}/>
    </AbsoluteFill>
  );
};
export const IKLAN = {id: 'iklan', component: Iklan, durationInFrames: FRAMES, fps: THEME.frame.fps, width: W, height: H};
