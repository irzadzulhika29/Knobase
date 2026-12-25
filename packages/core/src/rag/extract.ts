import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { UserError } from "../errors.ts";

export type FileKind = "pdf" | "docx" | "txt" | "md";
export type Section = { heading?: string; page?: number; text: string };

const startsWith = (bytes: Uint8Array, ascii: string) =>
  ascii.split("").every((char, i) => bytes[i] === char.charCodeAt(0));

/** Jenis file ditentukan dari isinya; ekstensi hanya membedakan TXT dan MD. */
export function detectKind(name: string, bytes: Uint8Array): FileKind {
  const ext = name.toLowerCase().split(".").pop();
  if (startsWith(bytes, "%PDF-")) return "pdf";
  if (startsWith(bytes, "PK") && Buffer.from(bytes).includes("word/document.xml")) return "docx";
  if ((ext === "txt" || ext === "md" || ext === "markdown") && !bytes.includes(0)) return ext === "txt" ? "txt" : "md";
  throw new UserError("unsupported_type", "Isinya tidak dikenali. Gunakan file PDF, DOCX, TXT, atau MD.");
}

function decode(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function markdownSections(markdown: string): Section[] {
  const sections: Section[] = [];
  const path: string[] = [];
  let lines: string[] = [];
  let fenced = false;

  const flush = () => {
    const text = lines.join("\n").trim();
    if (text) sections.push({ heading: path.filter(Boolean).join(" > ") || undefined, text });
    lines = [];
  };

  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const match = fenced ? null : /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (match) {
      flush();
      const level = match[1]!.length;
      path.length = level - 1;
      path[level - 1] = match[2]!;
    } else {
      lines.push(line);
    }
  }
  flush();
  return sections;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };

/** HTML dari mammoth bentuknya terbatas, jadi cukup diubah ke markdown sederhana. */
function htmlToMarkdown(html: string): string {
  return html
    // Harus lebih dulu, supaya isi sel tabel dan butir daftar tetap dalam satu baris.
    .replace(/<\/p>(?=\s*<\/(td|th|li)>)/g, "")
    .replace(/<h([1-6])[^>]*>(.*?)<\/h\1>/gs, (_, level: string, inner: string) => {
      const title = inner.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      return title ? `\n\n${"#".repeat(Number(level))} ${title}\n\n` : "\n\n";
    })
    .replace(/<li[^>]*>/g, "\n- ")
    .replace(/<\/t[dh]>\s*<t[dh][^>]*>/g, " | ")
    .replace(/<\/tr>|<br\s*\/?>/g, "\n")
    .replace(/<\/(p|ul|ol|table)>/g, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#?\w+);/g, (whole, name: string) => ENTITIES[name] ?? whole);
}

export async function extract(kind: FileKind, bytes: Uint8Array): Promise<Section[]> {
  let sections: Section[];
  if (kind === "pdf") {
    try {
      // unpdf mengambil alih buffer-nya, jadi beri salinan.
      const pdf = await getDocumentProxy(bytes.slice());
      const { text } = await extractText(pdf, { mergePages: false });
      sections = text.map((page, i) => ({ page: i + 1, text: page }));
    } catch (error) {
      if (/password/i.test(String(error))) throw new UserError("protected", "PDF ini dikunci dengan kata sandi.");
      throw new UserError("unreadable", "File tidak bisa dibaca. Mungkin rusak atau tidak lengkap.");
    }
  } else if (kind === "docx") {
    const { value } = await mammoth
      .convertToHtml({ buffer: Buffer.from(bytes) }, { convertImage: mammoth.images.imgElement(async () => ({ src: "" })) })
      .catch(() => {
        throw new UserError("unreadable", "File tidak bisa dibaca. Mungkin rusak atau tidak lengkap.");
      });
    sections = markdownSections(htmlToMarkdown(value));
  } else {
    const text = decode(bytes);
    sections = kind === "md" ? markdownSections(text) : [{ text }];
  }

  const filled = sections
    // Postgres menolak karakter NUL di kolom teks.
    .map((s) => ({ ...s, text: s.text.replaceAll("\u0000", "").trim() }))
    .filter((s) => /[\p{L}\p{N}]/u.test(s.text));
  if (filled.length === 0) {
    throw new UserError(
      "no_text",
      kind === "pdf" ? "PDF ini tidak berisi teks. PDF hasil scan belum didukung." : "File ini tidak berisi teks.",
    );
  }
  return filled;
}
