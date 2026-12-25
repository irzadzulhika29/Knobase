import { NO_ANSWER } from "./prompt.ts";

const CITATION = /^\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\]/;
const PARTIAL_CITATION = /^\[[\d\s,]{0,20}$/;

/**
 * Menyaring jawaban selagi mengalir: penanda "tidak ada jawaban" tidak pernah sampai ke pengguna,
 * dan nomor sumber yang dikarang model dibuang. Teks yang belum bisa diputuskan ditahan dulu.
 */
export class AnswerFilter {
  noAnswer = false;
  readonly cited = new Set<number>();
  #held = "";
  readonly #sourceCount: number;
  readonly #showCitations: boolean;

  constructor(sourceCount: number, { showCitations = true } = {}) {
    this.#sourceCount = sourceCount;
    this.#showCitations = showCitations;
  }

  push(delta: string): string {
    if (this.noAnswer) return "";
    this.#held += delta;
    return this.#drain(false);
  }

  end(): string {
    return this.noAnswer ? "" : this.#drain(true);
  }

  #drain(final: boolean): string {
    let out = "";
    while (this.#held) {
      // Spasi sebelum "[" ikut ditahan, supaya kutipan yang dibuang tidak meninggalkan spasi ganda.
      const start = this.#held.search(/\s*\[/);
      if (start === -1) {
        const keep = final ? "" : /\s*$/.exec(this.#held)![0];
        out += this.#held.slice(0, this.#held.length - keep.length);
        this.#held = keep;
        break;
      }
      out += this.#held.slice(0, start);
      this.#held = this.#held.slice(start);

      const space = /^\s*/.exec(this.#held)![0];
      const rest = this.#held.slice(space.length);

      if (rest.startsWith(NO_ANSWER) || (final && rest.length > 2 && NO_ANSWER.startsWith(rest))) {
        this.noAnswer = true;
        this.#held = "";
        break;
      }
      if (!final && (NO_ANSWER.startsWith(rest) || PARTIAL_CITATION.test(rest))) break;

      const match = CITATION.exec(rest);
      if (match) {
        const valid = match[1]!.split(",").map(Number).filter((n) => n >= 1 && n <= this.#sourceCount);
        for (const n of valid) this.cited.add(n);
        if (valid.length && this.#showCitations) out += space + valid.map((n) => `[${n}]`).join("");
        this.#held = rest.slice(match[0].length);
      } else {
        out += `${space}[`;
        this.#held = rest.slice(1);
      }
    }
    return out;
  }
}
