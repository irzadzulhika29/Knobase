import { describe, expect, it } from "vitest";
import { DARK, LIGHT, readableOn } from "@knobase/core/color";
import { renderMarkdown } from "../src/dom.ts";

const html = (source: string) => renderMarkdown(source).map((node) => node.outerHTML).join("");

describe("renderMarkdown", () => {
  it("menampilkan HTML dari jawaban sebagai teks, bukan elemen", () => {
    const container = document.createElement("div");
    container.append(...renderMarkdown('<img src=x onerror="alert(1)"> **<b>tebal</b>**'));
    expect(container.querySelector("img, b")).toBeNull();
    expect(container.textContent).toBe('<img src=x onerror="alert(1)"> <b>tebal</b>');
  });

  it("membuat tautan yang aman dan menolak skema berbahaya", () => {
    expect(html("[beli](https://toko.test/)")).toContain('href="https://toko.test/" target="_blank" rel="noopener noreferrer"');
    expect(html("[mail](mailto:a@toko.test)")).toContain('href="mailto:a@toko.test"');
    expect(html("[klik](javascript:alert)")).toBe("<p>[klik](javascript:alert)</p>");
  });

  it("menampilkan nomor kutipan sebagai superskrip", () => {
    expect(html("Buka pukul 07.00 [2]")).toBe("<p>Buka pukul 07.00 <sup>2</sup></p>");
  });
});

describe("readableOn", () => {
  it.each([
    ["#1EC0DA", DARK],
    ["#FFEB3B", DARK],
    ["#26368B", LIGHT],
    ["#000000", LIGHT],
  ])("%s memakai teks %s", (accent, text) => expect(readableOn(accent)).toBe(text));
});
