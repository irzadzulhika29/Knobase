import type { ComponentProps, ReactNode } from "react";
import { Card } from "./card";
import { segmentsClass } from "./segments";
import { PageHeader } from "./sheet";

/** Balok abu-abu seukuran isi yang akan datang. */
export const Bone = ({ className = "" }: { className?: string }) => <span className={`bone block rounded-lg ${className}`} />;

export const Bones = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`bones ${className}`}>
    <p className="sr-only">Memuat</p>
    <div aria-hidden="true" className="contents">
      {children}
    </div>
  </div>
);

type Props = ComponentProps<typeof PageHeader> & { children: ReactNode; className?: string };

/** Judulnya langsung tampil karena sudah pasti; hanya bagian yang menunggu data yang berupa kerangka. */
export const Loading = ({ children, className = "", ...header }: Props) => (
  <>
    <PageHeader {...header} />
    <Bones className={`flex flex-col gap-6 ${className}`}>{children}</Bones>
  </>
);

/** Tombol dan kotak cari di kanan judul. */
export const ActionBones = ({ search = false }: { search?: boolean }) => (
  <>
    {search && <Bone className="h-12 min-w-0 flex-1 rounded-xl! sm:w-64 sm:flex-none" />}
    <Bone className="h-12 w-32 rounded-xl!" />
  </>
);

export const SegmentBones = ({ widths, className = "flex" }: { widths: string[]; className?: string }) => (
  <span className={`${segmentsClass} ${className}`}>
    {widths.map((width, index) => (
      <Bone key={index} className={`h-10 ${width}`} />
    ))}
  </span>
);

const NAME_WIDTHS = ["w-48", "w-36", "w-56", "w-40", "w-52"];

/** Baris tabel memakai gaya tabel aslinya, jadi di HP ikut menjadi kartu dua baris. */
export const TableBones = ({ heads, rows = 5 }: { heads: string[]; rows?: number }) => (
  <table className="data-table tiled">
    <thead>
      <tr>
        {heads.map((head) => (
          <th key={head}>{head}</th>
        ))}
      </tr>
    </thead>
    <tbody>
      {Array.from({ length: rows }, (_, row) => (
        <tr key={row}>
          <td>
            <span className="flex items-center gap-3.5">
              <Bone className="size-10 shrink-0 rounded-xl!" />
              <Bone className={`h-4 max-w-full ${NAME_WIDTHS[row % NAME_WIDTHS.length]}`} />
            </span>
          </td>
          {heads.slice(1).map((head) => (
            <td key={head}>
              <Bone className="my-0.5 h-4 w-20 max-w-full" />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

/** Panel percakapan: kepala, dua gelembung, dan kotak ketik. */
export const ChatBones = ({ className = "" }: { className?: string }) => (
  <Card className={`flex min-h-0 flex-col overflow-clip ${className}`}>
    <div className="flex h-[61px] shrink-0 items-center gap-3 border-b border-line px-5">
      <Bone className="size-9 rounded-full!" />
      <Bone className="h-5 w-32" />
    </div>
    <div className="grow px-5 py-5">
      <div className="mx-auto max-w-[860px] space-y-4">
        <Bone className="h-11 w-3/5 max-w-80 rounded-2xl!" />
        <div className="flex flex-wrap gap-2">
          <Bone className="h-10 w-44 rounded-xl!" />
          <Bone className="h-10 w-36 rounded-xl!" />
        </div>
      </div>
    </div>
    <div className="px-3 pb-3 sm:px-5 sm:pb-4">
      <Bone className="mx-auto h-[54px] max-w-[860px] rounded-2xl!" />
    </div>
  </Card>
);

export const FieldBone = ({ className = "h-11" }: { className?: string }) => (
  <div>
    <Bone className="mt-1 mb-2.5 h-3.5 w-28" />
    <Bone className={`rounded-xl! ${className}`} />
  </div>
);
