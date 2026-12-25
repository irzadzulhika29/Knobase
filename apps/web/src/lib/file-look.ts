import type { Tone } from "@/components/icon-tile";
import { CircleAlert, CircleCheck, Clock, Files, FileText, FileType, type IconType, LoaderCircle } from "@/components/icons";
import type { FileRow } from "./documents";

export const FILE_KIND: Record<FileRow["kind"], [icon: IconType, tone: Tone]> = {
  pdf: [FileText, "amber"],
  docx: [Files, "sky"],
  txt: [FileType, "mint"],
  md: [FileType, "green"],
};

export const FILE_STATUS: Record<FileRow["status"], [label: string, icon: IconType, className: string]> = {
  queued: ["Menunggu", Clock, "text-muted"],
  processing: ["Diproses", LoaderCircle, "text-accent-deep [&>svg]:animate-spin"],
  ready: ["Siap", CircleCheck, "text-ok"],
  failed: ["Gagal", CircleAlert, "text-danger"],
};
