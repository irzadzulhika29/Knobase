import { CircleAlert, CircleCheck, Clock, FileText, FileType, Files, LoaderCircle, type LucideIcon } from "lucide-react";
import type { Tone } from "@/components/icon-tile";
import type { FileRow } from "./documents";

export const FILE_KIND: Record<FileRow["kind"], [icon: LucideIcon, tone: Tone]> = {
  pdf: [FileText, "amber"],
  docx: [Files, "sky"],
  txt: [FileType, "mint"],
  md: [FileType, "green"],
};

export const FILE_STATUS: Record<FileRow["status"], [label: string, icon: LucideIcon, className: string]> = {
  queued: ["Menunggu", Clock, "text-muted"],
  processing: ["Diproses", LoaderCircle, "text-accent-deep [&>svg]:animate-spin"],
  ready: ["Siap", CircleCheck, "text-ok"],
  failed: ["Gagal", CircleAlert, "text-danger"],
};
