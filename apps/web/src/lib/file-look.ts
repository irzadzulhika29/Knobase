import { CircleAlert, CircleCheck, Clock, Files, FileText, FileType, type IconType, LoaderCircle } from "@/components/icons";
import type { FileRow } from "./documents";

export const FILE_KIND: Record<FileRow["kind"], IconType> = {
  pdf: FileText,
  docx: Files,
  txt: FileType,
  md: FileType,
};

export const FILE_STATUS: Record<FileRow["status"], [label: string, icon: IconType, className: string]> = {
  queued: ["Menunggu", Clock, "text-muted"],
  processing: ["Diproses", LoaderCircle, "text-accent-deep [&>svg]:animate-spin"],
  ready: ["Siap", CircleCheck, "text-ok"],
  failed: ["Gagal", CircleAlert, "text-danger"],
};
