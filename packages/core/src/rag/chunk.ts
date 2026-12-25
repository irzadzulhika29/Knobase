import type { Section } from "./extract.ts";

export type ChunkInput = { ordinal: number; heading: string | null; page: number | null; text: string };

/** Sekitar 4 karakter per token: target 500 token, tumpang tindih 50 token. */
const TARGET = 2000;
const MAX = 2400;
const OVERLAP = 200;

type Piece = { text: string; glue: string };

/** Batas pemecahan dari yang paling alami: paragraf, baris, kalimat, kata. */
const SEPARATORS: [RegExp, string][] = [
  [/\n{2,}/, "\n\n"],
  [/\n/, "\n"],
  [/(?<=[.!?])\s+/, " "],
  [/\s+/, " "],
];

function split(text: string, glue = "\n\n", level = 0): Piece[] {
  if (text.length <= TARGET) return [{ text, glue }];
  const separator = SEPARATORS[level];
  // Satu "kata" yang lebih panjang dari target, misalnya data base64.
  if (!separator) return text.match(new RegExp(`.{1,${TARGET / 2}}`, "gsu"))!.map((part) => ({ text: part, glue: "" }));
  return text
    .split(separator[0])
    .filter((part) => part.trim())
    .flatMap((part) => split(part, separator[1], level + 1));
}

function tail(text: string): string {
  const cut = text.slice(-OVERLAP);
  const space = cut.search(/\s/);
  return space === -1 ? "" : cut.slice(space + 1);
}

export function chunkSections(sections: Section[]): ChunkInput[] {
  const chunks: ChunkInput[] = [];
  for (const { heading = null, page = null, text } of sections) {
    const add = (value: string) => chunks.push({ ordinal: chunks.length, heading, page, text: value });
    let current = "";
    for (const piece of split(text)) {
      if (current && current.length + piece.glue.length + piece.text.length > TARGET) {
        add(current);
        const overlap = tail(current);
        current = overlap.length + piece.glue.length + piece.text.length <= MAX ? overlap : "";
      }
      current = current ? current + piece.glue + piece.text : piece.text;
    }
    if (current) add(current);
  }
  return chunks;
}
