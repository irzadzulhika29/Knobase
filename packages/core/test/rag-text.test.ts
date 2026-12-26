import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import { describe, expect, test } from "vitest";
import { chunkSections } from "../src/rag/chunk.ts";
import { detectKind, extract } from "../src/rag/extract.ts";
import { rrf } from "../src/rag/rrf.ts";
import { createDiskStore } from "../src/storage.ts";
import { makeDocx, makePdf } from "./files.ts";

const bytes = (text: string) => new TextEncoder().encode(text);

describe("penyimpanan", () => {
  test("menyimpan, membaca, menghapus, dan menolak key di luar folder", async () => {
    const store = createDiskStore(await mkdtemp(join(tmpdir(), "knobase-")));
    await store.put("ws/a", bytes("halo"));
    expect(new TextDecoder().decode(await store.get("ws/a"))).toBe("halo");
    await store.delete("ws/a");
    await store.delete("ws/a");
    await expect(store.get("ws/a")).rejects.toThrow();
    await expect(store.put("../luar", bytes("x"))).rejects.toThrow("di luar folder");
  });
});

describe("jenis file", () => {
  test("ditentukan dari isi", () => {
    expect(detectKind("catatan.txt", bytes("%PDF-1.7 ..."))).toBe("pdf");
    expect(detectKind("faq.md", bytes("# FAQ"))).toBe("md");
    expect(() => detectKind("palsu.pdf", bytes("bukan pdf"))).toThrow("Isinya tidak dikenali");
    expect(() => detectKind("biner.txt", new Uint8Array([72, 0, 1]))).toThrow("Isinya tidak dikenali");
  });
});

describe("ekstraksi", () => {
  test("markdown mempertahankan jalur heading dan mengabaikan # di blok kode", async () => {
    const md = "Pembuka\n\n# Pengiriman\n\n## Luar Jawa\n\n3 hari\n\n```\n# bukan heading\n```\n\n# Retur\n\n7 hari";
    expect(await extract("md", bytes(md))).toEqual([
      { heading: undefined, text: "Pembuka" },
      { heading: "Pengiriman > Luar Jawa", text: "3 hari\n\n```\n# bukan heading\n```" },
      { heading: "Retur", text: "7 hari" },
    ]);
  });

  test("heading boleh ditutup #, dan baris jahat tidak membuat server macet", async () => {
    expect(await extract("md", bytes("## Harga ##\n\nRp50.000"))).toEqual([{ heading: "Harga", text: "Rp50.000" }]);
    const startedAt = performance.now();
    for (const filler of [" ", "#", " #"]) await extract("md", bytes(`# a${filler.repeat(200_000)}b\n\nisi`));
    // Banyak baris pendek juga harus tetap murah.
    await extract("md", bytes(`# a${" ".repeat(290)}b\n`.repeat(20_000) + "isi"));
    expect(performance.now() - startedAt).toBeLessThan(3000);
  });

  test("docx yang mengembang jauh melebihi ukurannya ditolak", async () => {
    const zip = await JSZip.loadAsync(await makeDocx());
    zip.file("word/isi.bin", new Uint8Array(60 * 1024 * 1024));
    const bomb = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
    expect(bomb.length).toBeLessThan(200_000);
    await expect(extract("docx", bomb)).rejects.toMatchObject({ code: "too_long" });
  });

  test("docx mempertahankan heading dan baris tabel", async () => {
    const sections = await extract("docx", await makeDocx());
    expect(sections[0]).toMatchObject({ heading: "Harga", text: expect.stringContaining("Kopi Gayo & susu") });
    expect(sections[0]!.text).toContain("Robusta | Rp50.000");
  });

  test("pdf membawa nomor halaman", async () => {
    const sections = await extract("pdf", makePdf(["Jam buka 08.00", "Alamat Bandung"]));
    expect(sections).toEqual([
      { page: 1, text: "Jam buka 08.00" },
      { page: 2, text: "Alamat Bandung" },
    ]);
  });

  test("pdf tanpa teks dan file rusak memberi alasan yang jelas", async () => {
    await expect(extract("pdf", makePdf([""]))).rejects.toMatchObject({ code: "no_text" });
    await expect(extract("pdf", bytes("%PDF-1.7 rusak"))).rejects.toMatchObject({ code: "unreadable" });
    await expect(extract("docx", bytes("PK rusak"))).rejects.toMatchObject({ code: "unreadable" });
  });
});

describe("pemotongan", () => {
  const words = (n: number) => Array.from({ length: n }, (_, i) => `kata${i}`);

  test("ukuran dibatasi, bertumpang tindih, heading ikut, tidak ada kata hilang", () => {
    const text = words(3000).join(" ");
    const chunks = chunkSections([{ heading: "Bab 1", page: 4, text }]);
    expect(chunks.length).toBeGreaterThan(5);
    expect(Math.max(...chunks.map((c) => c.text.length))).toBeLessThanOrEqual(2400);
    expect(chunks.every((c, i) => c.heading === "Bab 1" && c.page === 4 && c.ordinal === i)).toBe(true);
    expect(new Set(chunks.flatMap((c) => c.text.split(/\s+/)))).toEqual(new Set(words(3000)));
    for (let i = 1; i < chunks.length; i++) {
      const lastWord = chunks[i - 1]!.text.split(" ").at(-1)!;
      expect(chunks[i]!.text.split(" ").slice(0, 60)).toContain(lastWord);
    }
  });

  test("teks tanpa spasi tetap dibatasi ukurannya", () => {
    const chunks = chunkSections([{ text: "x".repeat(10_000) }]);
    expect(Math.max(...chunks.map((c) => c.text.length))).toBeLessThanOrEqual(2400);
    expect(chunks.map((c) => c.text).join("").length).toBeGreaterThanOrEqual(10_000);
  });
});

test("rrf mengutamakan item yang muncul di kedua daftar", () => {
  expect(rrf([["a", "b", "c"], ["x", "b", "y"]])[0]).toBe("b");
});
