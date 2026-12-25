import type { ComponentProps, ReactNode } from "react";

/**
 * Set ikon Knobase, sekeluarga dengan logonya: bentuk terisi, sudut membulat, detail dilubangi, dan
 * lapisan belakang yang lebih muda. Warnanya mengikuti teks di sekitarnya.
 */
export type IconType = (props: ComponentProps<"svg">) => ReactNode;

const icon =
  (front: ReactNode, back?: ReactNode): IconType =>
  (props) => (
    <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true" {...props}>
      {back && <g opacity="0.36">{back}</g>}
      {front}
    </svg>
  );
const line = (d: string, width = 2.3) => <path d={d} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
const shape = (...d: string[]) => <path d={d.join("")} />;

/** Potongan jalur. Digabung dalam satu `shape`, bentuk kedua dan seterusnya menjadi lubang. */
const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const bar = (x: number, y: number, w: number) => box(x, y, w, 2, 1);

const DISC = shape(dot(12, 12, 10));
const FOLDER = "M2 9a3 3 0 0 1 3-3h3.2c1 0 1.8.4 2.4 1l.6.6c.4.4 1 .6 1.6.6H19a3 3 0 0 1 3 3V18.5a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z";
const BUBBLE = "M6 2.5h12a4 4 0 0 1 4 4v7.5a4 4 0 0 1-4 4h-6.3l-4.7 3.6a1 1 0 0 1-1.6-.8V18A4 4 0 0 1 2 14V6.5a4 4 0 0 1 4-4z";
const PAGE = "M7 2h6v4.5A3.5 3.5 0 0 0 16.5 10H20v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3z";
const PAGE_FOLD = shape("M15 2.3 19.7 7.9H16.5A1.5 1.5 0 0 1 15 6.4z");
const CHECK = "M7.6 12.4l3 3 5.8-6.2";

// Benda
export const Bot = icon(
  <>
    {line("M12 7V4.5")}
    {shape(box(3, 7, 18, 14, 5), box(7.5, 11.5, 2.6, 4.6, 1.3), box(13.9, 11.5, 2.6, 4.6, 1.3))}
  </>,
  shape(dot(12, 3.4, 2.2)),
);
export const Camera = icon(
  <>
    {shape(box(2, 6, 20, 15, 4.2), dot(12, 13.5, 4.5))}
    {shape(box(8, 3, 8, 4.5, 2))}
  </>,
  shape(dot(12, 13.5, 2.7)),
);
export const ChartNoAxesColumn = icon(shape(box(9.6, 3, 4.8, 18, 1.9)), shape(box(3, 11, 4.8, 10, 1.9), box(16.2, 7, 4.8, 14, 1.9)));
export const CircleAlert = icon(
  <>
    {line("M12 7.2v5.6", 2.5)}
    {shape(dot(12, 16.6, 1.4))}
  </>,
  DISC,
);
export const CircleCheck = icon(line(CHECK, 2.5), DISC);
export const CircleHelp = icon(
  <>
    {line("M9.2 9.3a2.9 2.9 0 1 1 4.4 2.5c-1 .6-1.6 1-1.6 1.9")}
    {shape(dot(12, 17.2, 1.35))}
  </>,
  DISC,
);
export const Clock = icon(line("M12 6.8V12l3.3 2.2", 2.4), DISC);
export const Code = icon(line("M9 8.5 5.7 12 9 15.5M15 8.5l3.3 3.5-3.3 3.5"), shape(box(1.5, 3.5, 21, 17, 4.5)));
export const Braces = icon(
  line("M9.7 7.5c-1.8 0-2 .9-2 2.2S7.2 12 6 12c1.2 0 1.7 1 1.7 2.3s.2 2.2 2 2.2M14.3 7.5c1.8 0 2 .9 2 2.2S16.8 12 18 12c-1.2 0-1.7 1-1.7 2.3s-.2 2.2-2 2.2", 2.1),
  shape(box(1.5, 3.5, 21, 17, 4.5)),
);
export const Coins = icon(shape(dot(9, 9, 7), box(8, 5.7, 2, 6.6, 1)), shape(dot(15.5, 15.5, 6.5)));
export const Copy = icon(shape(box(2.5, 8, 13.5, 13.5, 3.6)), shape(box(8, 2.5, 13.5, 13.5, 3.6)));
export const FileText = icon(shape(PAGE, bar(7.5, 12.5, 9), bar(7.5, 16.5, 5.5)), PAGE_FOLD);
export const FileType = icon(shape(PAGE, "M8.9 12h6.2a1.1 1.1 0 0 1 0 2.2h-2V18a1.1 1.1 0 0 1-2.2 0v-3.8h-2a1.1 1.1 0 0 1 0-2.2z"), PAGE_FOLD);
export const Files = icon(shape(box(3, 6, 13, 16, 3.2), bar(6.2, 11, 6.6), bar(6.2, 15.2, 4.2)), shape("M11.2 2h6.6A3.2 3.2 0 0 1 21 5.2v9.6a3.2 3.2 0 0 1-3.2 3.2h-.3V9.2a4.7 4.7 0 0 0-4.7-4.7H8.1A3.2 3.2 0 0 1 11.2 2z"));
export const Folder = icon(shape(FOLDER, dot(8.7, 14.8, 1.5), dot(15.3, 14.8, 1.5)), shape(box(5, 2.5, 14, 9, 2.4)));
export const FolderOpen = icon(shape(FOLDER, bar(6, 16.3, 7)), shape(box(11.5, 2.5, 8, 9, 2)));
export const Globe = icon(line("M2.9 12h18.2M12 2.9c4.6 5 4.6 13.2 0 18.2-4.6-5-4.6-13.2 0-18.2z", 1.9), DISC);
export const Inbox = icon(
  shape("M2.5 13h5a1.6 1.6 0 0 1 1.5 1.1 3.2 3.2 0 0 0 6 0 1.6 1.6 0 0 1 1.5-1.1h5v4.5a4 4 0 0 1-4 4h-11a4 4 0 0 1-4-4z"),
  shape(box(2.5, 2.5, 19, 16, 4)),
);
export const IdCard = icon(
  shape(box(3, 5.5, 18, 16.5, 4), dot(12, 11.6, 2.5), "M7.4 18.7c0-2.1 2-3.4 4.6-3.4s4.6 1.3 4.6 3.4z"),
  shape(box(9, 2, 6, 6, 2)),
);
export const Info = icon(
  <>
    {line("M12 11.3v5.2", 2.5)}
    {shape(dot(12, 7.5, 1.4))}
  </>,
  DISC,
);
export const KeyRound = icon(
  <>
    {shape(dot(8.5, 8.5, 6.5), dot(7.4, 7.4, 1.9))}
    {line("M12.5 12.5l7.7 7.7M16.4 16.4l2.6-2.6", 2.8)}
  </>,
);
export const Layers = icon(
  shape("M10.7 2.7a3 3 0 0 1 2.6 0l7.7 3.8a1.3 1.3 0 0 1 0 2.3l-7.7 3.8a3 3 0 0 1-2.6 0L3 8.8a1.3 1.3 0 0 1 0-2.3z"),
  line("M3.3 12.7l7.4 3.7a3 3 0 0 0 2.6 0l7.4-3.7M3.3 17l7.4 3.7a3 3 0 0 0 2.6 0l7.4-3.7", 2.2),
);
export const LayoutDashboard = icon(shape(box(2.5, 2.5, 8.5, 11, 2.6), box(13, 10.5, 8.5, 11, 2.6)), shape(box(13, 2.5, 8.5, 6, 2.4), box(2.5, 15.5, 8.5, 6, 2.4)));
export const Lock = icon(shape(box(3.5, 10, 17, 12, 3.8), box(10.9, 14, 2.2, 4, 1.1)), line("M7.7 10V7.3a4.3 4.3 0 0 1 8.6 0V10", 2.5));
export const LogOut = icon(line("M10.5 12h10.7M17.3 8l4 4-4 4", 2.5), shape(box(2.5, 2.5, 12, 19, 3.8)));
export const Mail = icon(shape("M2.3 6.9A4 4 0 0 1 6 4h12a4 4 0 0 1 3.7 2.9l-7.7 5.8a3.3 3.3 0 0 1-4 0z"), shape(box(2, 4, 20, 16.5, 4)));
export const MessageCircle = icon(
  shape("M12 2a9.7 9.7 0 1 1-4.6 18.2l-3.9 1.2a1 1 0 0 1-1.2-1.3l1.2-3.7A9.7 9.7 0 0 1 12 2z", dot(7.7, 11.7, 1.4), dot(12, 11.7, 1.4), dot(16.3, 11.7, 1.4)),
);
export const MessageSquareMore = icon(shape(BUBBLE, dot(7.5, 10.2, 1.4), dot(12, 10.2, 1.4), dot(16.5, 10.2, 1.4)));
export const MessageSquareText = icon(shape(BUBBLE, bar(6.5, 7.2, 11), bar(6.5, 11.3, 6.5)));
export const MessagesSquare = icon(
  shape("M5 8.5h9a3.5 3.5 0 0 1 3.5 3.5v3.5A3.5 3.5 0 0 1 14 19H9.6l-3.5 2.8a1 1 0 0 1-1.6-.8v-2A3.5 3.5 0 0 1 1.5 15.5V12A3.5 3.5 0 0 1 5 8.5z", bar(5.3, 12.7, 8.4)),
  shape(box(8.5, 2.5, 14, 9, 3.6)),
);
export const Palette = icon(
  shape(
    "M12 2.5c5.4 0 9.5 3.6 9.5 8.2 0 3-2.3 5-5 5h-1.8c-1.3 0-1.9 1.3-1.3 2.3.9 1.6.1 3.5-1.9 3.5-5.2 0-9-4.1-9-9.5s4.2-9.5 9.5-9.5z",
    dot(6.9, 12, 1.4),
    dot(9.5, 7.5, 1.4),
    dot(14.5, 7.2, 1.4),
    dot(17.7, 11, 1.4),
  ),
);
export const Pencil = icon(shape("M15.2 3.2a3 3 0 0 1 4.2 0l1.4 1.4a3 3 0 0 1 0 4.2L9.7 19.9l-5.6 1.5a1.2 1.2 0 0 1-1.5-1.5l1.5-5.6z"), shape(box(13.5, 19.2, 8, 2.5, 1.25)));
export const Reply = icon(
  shape("M9.6 4.3v4.2c7 .2 11 3.8 11.6 10.4.1.9-1 1.3-1.6.6-2.4-3-5.6-4.3-10-4.3v4.2a1 1 0 0 1-1.7.7l-6-7.2a1.6 1.6 0 0 1 0-2l6-7.3a1 1 0 0 1 1.7.7z"),
);
export const Save = icon(
  shape("M6 2.5h9.6a3 3 0 0 1 2.1.9l2.9 2.9a3 3 0 0 1 .9 2.1V18a3.5 3.5 0 0 1-3.5 3.5H6A3.5 3.5 0 0 1 2.5 18V6A3.5 3.5 0 0 1 6 2.5z", box(7.2, 5.2, 7.6, 3.2, 1.2), dot(12, 14.9, 3)),
);
export const Search = icon(line("M10.7 3.3a7.4 7.4 0 1 0 0 14.8 7.4 7.4 0 0 0 0-14.8zM16.3 16.3l4.4 4.4", 2.5), shape(dot(10.7, 10.7, 7)));
export const Send = icon(shape("M20 2.6c.9-.3 1.7.5 1.4 1.4l-5.7 16.7c-.4 1.1-1.9 1.2-2.4.1l-3.2-6.9-6.9-3.2c-1.1-.5-1-2 .1-2.4z"));
export const Settings = icon(
  <>
    {line("M12 3.8v1.7M12 18.5v1.7M3.8 12h1.7M18.5 12h1.7M6.2 6.2l1.2 1.2M16.6 16.6l1.2 1.2M6.2 17.8l1.2-1.2M16.6 7.4l1.2-1.2", 3.7)}
    <circle cx="12" cy="12" r="5.6" fill="none" stroke="currentColor" strokeWidth="4.2" />
  </>,
  shape(dot(12, 12, 3.5)),
);
export const Share2 = icon(
  <>
    {shape(dot(6, 12, 4))}
    {shape(dot(18, 5.5, 3.5))}
    {shape(dot(18, 18.5, 3.5))}
  </>,
  line("M18 5.5 6 12l12 6.5", 2.5),
);
export const ShieldCheck = icon(
  line(CHECK, 2.5),
  shape("M10.9 2.2a3 3 0 0 1 2.2 0l6 2.3A3 3 0 0 1 21 7.3V12c0 5-3.6 8.3-7.9 9.8a3.3 3.3 0 0 1-2.2 0C6.6 20.3 3 17 3 12V7.3a3 3 0 0 1 1.9-2.8z"),
);
export const SlidersHorizontal = icon(
  <>
    {shape(dot(8.5, 7.3, 3.5))}
    {shape(dot(15.5, 16.7, 3.5))}
  </>,
  line("M3 7.3h18M3 16.7h18", 2.5),
);
export const Square = icon(shape(box(5.5, 5.5, 13, 13, 3.5)));
export const Trash2 = icon(
  <>
    {shape(box(3, 4.7, 18, 2.9, 1.45))}
    {shape(box(8.3, 2, 7.4, 4, 1.7))}
    {line("M10 12v5M14 12v5", 2)}
  </>,
  shape("M4.7 7.6h14.6l-.9 11a3.7 3.7 0 0 1-3.7 3.4H9.3a3.7 3.7 0 0 1-3.7-3.4z"),
);
export const Upload = icon(
  line("M12 15.5V4M7.5 8.2 12 3.7l4.5 4.5", 2.5),
  shape("M3.5 12.5h17a1.3 1.3 0 0 1 1.3 1.3V17a4.5 4.5 0 0 1-4.5 4.5H6.7A4.5 4.5 0 0 1 2.2 17v-3.2a1.3 1.3 0 0 1 1.3-1.3z"),
);
export const UserRound = icon(shape(dot(12, 7.2, 5)), shape("M3 19.3c0-3.5 4-5.8 9-5.8s9 2.3 9 5.8c0 1.6-1.2 2.7-2.9 2.7H5.9C4.2 22 3 20.9 3 19.3z"));
export const Zap = icon(shape("M13.6 2.5 4.6 13a1.2 1.2 0 0 0 .9 2h5.1l-1 6.2c-.2 1.2 1.2 1.8 1.9.9l8.7-10.7a1.2 1.2 0 0 0-.9-2h-5l1.1-6c.2-1.2-1.1-1.8-1.8-.9z"));

// Tanda kendali: tetap garis, supaya terbaca cepat di ukuran kecil
export const ArrowLeft = icon(line("M20 12H4.5M11 5.5 4.5 12l6.5 6.5"));
export const ArrowUp = icon(line("M12 20V4.5M5.5 11 12 4.5l6.5 6.5", 2.6));
export const Check = icon(line("M4.8 12.7l4.7 4.8L19.2 7", 2.7));
export const ChevronDown = icon(line("M6 9.2l6 6 6-6", 2.6));
export const ChevronRight = icon(line("M9.2 6l6 6-6 6", 2.6));
export const ChevronsUpDown = icon(line("M7.5 9 12 4.5 16.5 9M7.5 15l4.5 4.5 4.5-4.5", 2.5));
export const Ellipsis = icon(shape(dot(4.8, 12, 2.1), dot(12, 12, 2.1), dot(19.2, 12, 2.1)));
export const LoaderCircle = icon(line("M12 3.2a8.8 8.8 0 0 1 8.8 8.8", 2.8), line("M12 3.2a8.8 8.8 0 1 0 0 17.6 8.8 8.8 0 0 0 0-17.6z", 2.8));
export const MenuIcon = icon(line("M4 6.5h16M4 12h16M4 17.5h10", 2.5));
export const Plus = icon(line("M12 5v14M5 12h14", 2.6));
export const RotateCcw = icon(line("M4.2 12a7.9 7.9 0 1 0 2.6-5.8L4 8.7M4 4v4.7h4.7", 2.4));
export const RotateCw = icon(line("M19.8 12a7.9 7.9 0 1 1-2.6-5.8L20 8.7M20 4v4.7h-4.7", 2.4));
export const X = icon(line("M6.3 6.3l11.4 11.4M17.7 6.3 6.3 17.7", 2.6));
