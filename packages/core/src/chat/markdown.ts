/**
 * Markdown secukupnya untuk jawaban bot. Hasilnya pohon data, bukan HTML,
 * jadi tag dari model atau dari file selalu tampil sebagai teks biasa.
 */
export type Inline =
  | { type: "text" | "code"; text: string }
  | { type: "strong" | "em"; children: Inline[] }
  | { type: "link"; href: string; children: Inline[] }
  | { type: "cite"; n: number }
  | { type: "break" };
export type Block =
  | { type: "paragraph" | "heading"; children: Inline[] }
  | { type: "list"; ordered: boolean; start: number; items: Inline[][] };

const INLINE =
  /`([^`\n]+)`|\*\*(\S(?:[^\n]*?\S)?)\*\*|(?<![*\w])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?![*\w])|\[([^\]\n]+)\]\(([^()\s]+)\)|\[(\d{1,2})\]|(https?:\/\/[^\s<>()[\]]*[^\s<>()[\].,;:!?"'*])|\n/g;

export function safeHref(value: string): string | null {
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function parseInline(source: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  const text = (value: string) => value && out.push({ type: "text", text: value });
  for (const match of source.matchAll(INLINE)) {
    const [whole, code, strong, em, label, target, cite, bare] = match;
    text(source.slice(last, match.index));
    last = match.index + whole.length;
    if (code !== undefined) out.push({ type: "code", text: code });
    else if (strong !== undefined) out.push({ type: "strong", children: parseInline(strong) });
    else if (em !== undefined) out.push({ type: "em", children: parseInline(em) });
    else if (label !== undefined) {
      const href = safeHref(target!);
      if (href) out.push({ type: "link", href, children: [{ type: "text", text: label }] });
      else text(whole);
    } else if (cite !== undefined) out.push({ type: "cite", n: Number(cite) });
    else if (bare !== undefined) out.push({ type: "link", href: safeHref(bare) ?? bare, children: [{ type: "text", text: bare }] });
    else out.push({ type: "break" });
  }
  text(source.slice(last));
  return out;
}

const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBER = /^\s*(\d{1,3})[.)]\s+(.*)$/;
const HEADING = /^#{1,6}\s+(.*)$/;

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  let lines: string[] = [];
  const flush = () => {
    if (lines.length) blocks.push({ type: "paragraph", children: parseInline(lines.join("\n")) });
    lines = [];
  };
  let gap = false;
  for (const line of source.replaceAll("\r", "").split("\n")) {
    const number = NUMBER.exec(line);
    const item = number?.[2] ?? BULLET.exec(line)?.[1];
    const heading = HEADING.exec(line)?.[1];
    const previous = blocks.at(-1);
    if (item !== undefined) {
      flush();
      const list = blocks.at(-1);
      if (list?.type === "list" && list.ordered === Boolean(number)) list.items.push(parseInline(item));
      else blocks.push({ type: "list", ordered: Boolean(number), start: Number(number?.[1] ?? 1), items: [parseInline(item)] });
    } else if (heading !== undefined) {
      flush();
      blocks.push({ type: "heading", children: parseInline(heading) });
    } else if (!line.trim()) {
      flush();
    } else if (!gap && !lines.length && previous?.type === "list") {
      // Baris lanjutan dari butir sebelumnya.
      previous.items.at(-1)!.push({ type: "break" }, ...parseInline(line.trim()));
    } else {
      lines.push(line.trim());
    }
    gap = !line.trim();
  }
  flush();
  return blocks;
}
