import type {CSSProperties, ReactNode} from 'react';
import {bezier, Caption, ramp} from './kit/motion';
import {resolve, stack, type VideoTheme} from './kit/theme';

// Merek Knobase untuk semua video. Warnanya sama dengan apps/web/src/app/globals.css.

export const INK = '#00261d', GREEN = '#56e16c', DEEP = '#0a6e3a', SOFT = '#e4fae7', WHITE = '#ffffff';
// Salinan lokal dari Google Fonts (OFL), supaya render tidak bergantung jaringan.
const inter = {file: 'font/inter.woff2'};
const schibsted = {file: 'font/schibsted-grotesk.woff2'};

export const brand = (frame: {w: number; h: number}, caption: number): VideoTheme =>
  resolve({
    name: 'knobase',
    color: {
      paper: SOFT, ink: INK, muted: '#47594f', faint: '#a9c4b0', hair: '#cfe9d4', well: WHITE, accent: DEEP, onAccent: WHITE,
      dark: {paper: INK, ink: WHITE, muted: '#a5c3b7', faint: '#4d7265', hair: '#1c4a3d', well: '#0a382c', accent: GREEN, onAccent: INK},
    },
    font: {
      display: {family: 'Schibsted Grotesk', weight: 700, fallback: 'Arial, sans-serif', src: schibsted, licence: 'ofl'},
      text: {family: 'Inter', weight: 400, fallback: 'Arial, sans-serif', src: inter, licence: 'ofl'},
    },
    type: {caption: {size: caption, weight: 700, leading: 1.08, tracking: -0.025}},
    shape: {radius: {panel: 36, control: 18, device: 64}},
    motion: {blur: {whip: 8, move: 4}},
    frame: {...frame, fps: 60, scale: 1},
  });

/** Teks besar satu atau dua baris. Baris kedua menyusul setengah ketukan. */
export function Lines({theme, lines, from, to, frame, x, y, color}: {theme: VideoTheme; lines: string[]; from: number; to: number; frame: number; x: number; y: number; color?: string}) {
  const step = theme.type.caption.size * theme.type.caption.leading;
  return <>{lines.map((text, i) => <Caption key={text} theme={theme} text={text} from={from + i * 9} to={to + i * 3} frame={frame} x={x} y={y + i * step} color={color}/>)}</>;
}

export const settle = bezier([0.16, 1, 0.3, 1]);
/** Datang dengan sedikit lewat lalu kembali. */
export const pop = (frame: number, at: number, len = 26) => {
  const t = Math.min(1, Math.max(0, (frame - at) / len));
  return t === 0 ? 0 : t === 1 ? 1 : 1 - Math.exp(-5.2 * t) * Math.cos(6.6 * t) * (1 - t);
};
export const fade = (frame: number, at: number, len = 8) => ramp(frame, [at, at + len], [0, 1]);
/** Mata menutup sebentar di tiap frame yang disebut. */
export const blink = (frame: number, at: number[]) => at.reduce((open, a) => Math.min(open, frame <= a || frame >= a + 12 ? 1 : Math.abs((frame - a - 6) / 6) * 0.92 + 0.08), 1);

export const FOLDER = {
  body: 'M48 176a56 56 0 0 1 56-56h62c20 0 34 6 46 18l10 10c8 8 18 12 30 12h156a56 56 0 0 1 56 56v138a56 56 0 0 1-56 56H104a56 56 0 0 1-56-56z',
  tail: 'M228 408l-82 66c-11 9-26 1-26-13v-55z',
};
/** Muka folder Knobase di kotak 512. Ekor, mata, dan senyumnya bisa tumbuh sendiri-sendiri. */
export function Face({tail = 1, eyes = 1, smile = 1, look = [0, 0], fill = GREEN}: {tail?: number; eyes?: number; smile?: number; look?: [number, number]; fill?: string}) {
  return (
    <>
      <path d={FOLDER.tail} fill={fill} transform={`translate(170 400) scale(${Math.max(0.001, tail)}) translate(-170 -400)`}/>
      <path d={FOLDER.body} fill={fill}/>
      <g transform={`translate(${look[0]} ${look[1]})`}>
        {smile > 0 && <path d="M224 304q32 36 64 0" fill="none" stroke={INK} strokeWidth={18} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - smile}/>}
        {[176, 336].map(x => (
          <g key={x} transform={`translate(${x} 276) scale(1 ${Math.max(0.001, eyes)})`} opacity={eyes > 0 ? 1 : 0}>
            <circle r={34} fill={INK}/>
            <circle cx={11} cy={-12} r={11} fill={WHITE}/>
          </g>
        ))}
      </g>
    </>
  );
}

/** Logo utuh, dengan kotak gelapnya. `edge` memberi garis supaya kotaknya terbaca di latar gelap. */
export function Mark({size, eyes = 1, look, edge, style}: {size: number; eyes?: number; look?: [number, number]; edge?: string; style?: CSSProperties}) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" style={{display: 'block', overflow: 'visible', ...style}}>
      <rect width={512} height={512} rx={136} fill={INK} stroke={edge} strokeWidth={edge ? 6 : 0}/>
      <g transform="translate(5 -5) scale(.98)">
        <rect x={160} y={58} width={222} height={160} rx={28} fill={WHITE}/>
        <path d="M206 104h130" stroke={DEEP} strokeWidth={18} strokeLinecap="round"/>
        <Face eyes={eyes} look={look}/>
      </g>
    </svg>
  );
}

export const Text = ({theme, size, weight = 400, color, children, style}: {theme: VideoTheme; size: number; weight?: number; color: string; children: ReactNode; style?: CSSProperties}) => (
  <div style={{fontFamily: stack(weight >= 700 ? theme.font.display : theme.font.text), fontSize: size, fontWeight: weight, lineHeight: 1.3, letterSpacing: weight >= 700 ? '-0.02em' : '-0.01em', color, whiteSpace: 'nowrap', ...style}}>{children}</div>
);

/** Teks yang muncul kata demi kata. Barisnya sudah dipotong tangan supaya tingginya tetap. */
export function Stream({lines, frame, at, per = 5}: {lines: string[]; frame: number; at: number; per?: number}) {
  let n = 0;
  return <>{lines.map(line => <div key={line}>{line.split(' ').map((word, i) => <span key={i} style={{opacity: fade(frame, at + per * n++, 7)}}>{word} </span>)}</div>)}</>;
}

export function Dots({frame, color, size = 16}: {frame: number; color: string; size?: number}) {
  return (
    <div style={{display: 'flex', gap: size * 0.7, alignItems: 'center', height: '100%'}}>
      {[0, 1, 2].map(i => <div key={i} style={{width: size, height: size, borderRadius: size, background: color, transform: `translateY(${-Math.max(0, Math.sin(frame / 6 - i * 0.9)) * size * 0.7}px)`}}/>)}
    </div>
  );
}

