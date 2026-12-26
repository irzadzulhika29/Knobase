/**
 * Merekam layar Knobase untuk video demo: tiap keadaan difoto, letak tombolnya dicatat.
 *   npm run rekam            (dari folder video/, setelah `npm run build` di akar repo)
 * Memakai database lokal "knobase_eval" dan penyimpanan sementara, tetapi AI dan Pinecone asli dari .env,
 * supaya jawaban di video benar-benar datang dari model. Vektornya dihapus lagi di akhir.
 */
import { type ChildProcess, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, type Locator, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";
import { createDb } from "../../packages/core/src/db/client.ts";
import { recreateLocalDatabase } from "../../packages/core/src/db/local.ts";
import { persona, project } from "../../packages/core/src/db/schema/index.ts";
import { loadEnv } from "../../packages/core/src/env.ts";
import { createVectors } from "../../packages/core/src/vectors/index.ts";

const root = resolve(import.meta.dirname, "../..");
const out = join(root, "video/public/demo");
const sharp = createRequire(join(root, "apps/web/package.json"))("sharp");
process.chdir(root);
process.loadEnvFile(".env");
const url = await recreateLocalDatabase("knobase_eval");
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const folder = await mkdtemp(join(tmpdir(), "knobase-rekam-"));
const WEB = "http://localhost:3101", API = "http://localhost:4100", SITE = "http://localhost:5501";
const env = { ...process.env, DATABASE_URL: url, BETTER_AUTH_URL: WEB, API_URL: API, API_PORT: "4100", STORAGE_DIR: folder, SUPABASE_URL: "", SUPABASE_SECRET_KEY: "", RESEND_API_KEY: "", EMAIL_FROM: "" };

const children: ChildProcess[] = [];
const start = (args: string[], cwd: string, more = {}) => {
  const child = spawn(process.execPath, args, { cwd, env: { ...env, ...more }, stdio: ["ignore", "ignore", "inherit"] });
  children.push(child);
};
// Alamat API di layar memakai domain contoh, sama seperti di halaman depan.
start([join(root, "node_modules/next/dist/bin/next"), "start", "-p", "3101"], join(root, "apps/web"), { API_URL: "https://api.domainmu.com" });
start(["src/server.ts"], join(root, "apps/api"));
start(["src/worker.ts"], join(root, "apps/api"));

type Box = { x: number; y: number; w: number; h: number };
const shots: Record<string, string> = {};
const boxes: Record<string, Box> = {};
const seqs: Record<string, { box: Box; frames: string[] }> = {};
let count = 0, bytes = 0;

const SIZE = { width: 1280, height: 800 };
async function save(name: string, png: Buffer) {
  const webp = await sharp(png).webp({ quality: 92 }).toBuffer();
  bytes += webp.length;
  count++;
  await writeFile(join(out, `${name}.webp`), webp);
  return `demo/${name}.webp`;
}
const shot = async (page: Page, name: string) => void (shots[name] = await save(name, await page.screenshot({ caret: "hide" })));
const boxOf = async (target: Locator): Promise<Box> => {
  const b = (await target.boundingBox())!;
  return { x: b.x, y: b.y, w: b.width, h: b.height };
};
const box = async (name: string, target: Locator) => void (boxes[name] = await boxOf(target));
const clipOf = (b: Box) => {
  const x = Math.max(0, Math.floor(b.x)), y = Math.max(0, Math.floor(b.y));
  return { x, y, width: Math.min(SIZE.width - x, Math.ceil(b.w) + 1), height: Math.min(SIZE.height - y, Math.ceil(b.h) + 1) };
};
async function frame(page: Page, name: string, clip: ReturnType<typeof clipOf>) {
  const seq = (seqs[name] ??= { box: { x: clip.x, y: clip.y, w: clip.width, h: clip.height }, frames: [] });
  seq.frames.push(await save(`${name}-${String(seq.frames.length).padStart(3, "0")}`, await page.screenshot({ clip, caret: "hide" })));
}
/** Mengetik huruf demi huruf; `area` difoto setelah tiap huruf. */
async function typing(page: Page, name: string, field: Locator, text: string, area: Locator) {
  await field.focus();
  const clip = clipOf(await boxOf(area));
  await frame(page, name, clip);
  for (const letter of text) {
    await page.keyboard.type(letter);
    await frame(page, name, clip);
  }
}
/** Memutar ulang jawaban yang sudah selesai, kata demi kata, langsung di halaman aslinya. */
async function replay(page: Page, name: string, log: Locator, last: Locator, rest: string) {
  const clip = clipOf(await boxOf(log));
  const total = await last.evaluate((bubble, rest) => {
    const w = window as unknown as { cut: (n: number) => void };
    const extra = [...bubble.querySelectorAll<HTMLElement>(rest)];
    const parent = bubble.parentElement!;
    for (const sibling of [...parent.children].slice([...parent.children].indexOf(bubble) + 1)) extra.push(sibling as HTMLElement);
    const nodes: [Text, string][] = [];
    const walker = document.createTreeWalker(bubble, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      if (!extra.some((e) => e.contains(node))) nodes.push([node, node.data]);
    }
    const words = nodes.map(([, text]) => text).join("").match(/\S+\s*/g) ?? [];
    const scroller = bubble.closest<HTMLElement>("[role=log]")!;
    scroller.style.scrollBehavior = "auto";
    w.cut = (n) => {
      let left = words.slice(0, n).join("").length;
      for (const [node, text] of nodes) {
        node.data = text.slice(0, Math.max(0, left));
        left -= text.length;
        const holder = node.parentElement!;
        if (holder !== bubble) holder.style.visibility = node.data ? "" : "hidden";
      }
      for (const e of extra) e.style.display = n > words.length ? "" : "none";
      scroller.scrollTop = scroller.scrollHeight;
    };
    return words.length;
  }, rest);
  for (let n = 1; n <= total + 1; n++) {
    await page.evaluate((n) => (window as unknown as { cut: (n: number) => void }).cut(n), n);
    await frame(page, name, clip);
  }
}

let widget = "";
const site = createServer(async (_req, res) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end((await readFile(join(import.meta.dirname, "kedai.html"), "utf8")).replace("<!--WIDGET-->", widget));
});
await new Promise<void>((done) => site.listen(5501, done));

const { db, pool } = createDb(url, 2);
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? "msedge" });
let projectId = "", workspaceId = "";
const answers: Record<string, string> = {};
try {
  for (const address of [`${WEB}/masuk`, `${API}/health`]) {
    for (let i = 0; ; i++) {
      if (await fetch(address).then((r) => r.ok, () => false)) break;
      if (i > 60) throw new Error(`${address} tidak menyala`);
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  const context = await browser.newContext({ baseURL: WEB, viewport: SIZE, deviceScaleFactor: 3, locale: "id-ID", reducedMotion: "reduce" });
  await context.addInitScript(() => {
    addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = "*{animation:none!important;transition:none!important}";
      document.head.append(style);
      document.documentElement.spellcheck = false;
    });
  });
  const page = await context.newPage();
  await page.goto("/daftar");
  await page.getByLabel("Nama", { exact: true }).fill("Rani Pratama");
  await page.getByLabel("Email").fill("rani@contoh.test");
  await page.getByLabel("Kata sandi").fill("sandi-uji-video");
  await page.getByRole("button", { name: "Buat akun" }).click();
  await page.waitForURL("**/ringkasan");
  await page.waitForLoadState("networkidle");

  // 1. Buat project
  await shot(page, "awal");
  await box("projectBaru", page.getByRole("button", { name: "Project baru" }).first());
  await page.getByRole("button", { name: "Project baru" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await shot(page, "dialog");
  await typing(page, "namaProject", page.getByLabel("Nama project"), "Kopi Sinar Pagi", dialog);
  await box("buatProject", page.getByRole("button", { name: "Buat project" }));
  await page.getByRole("button", { name: "Buat project" }).click();
  await page.waitForURL("**/file");
  await page.waitForLoadState("networkidle");
  const base = page.url().replace(/\/file$/, "");
  projectId = base.split("/").at(-1)!;
  workspaceId = (await db.select({ id: project.workspaceId }).from(project).where(eq(project.id, projectId)))[0]!.id;

  // 2. Unggah file
  await page.mouse.move(0, 0);
  await shot(page, "fileKosong");
  const main = page.getByRole("main");
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File(["x"], "faq.md"));
    document.querySelector("main input[type=file]")!.parentElement!.dispatchEvent(new DragEvent("dragenter", { bubbles: true, dataTransfer: data }));
  });
  await page.waitForTimeout(200);
  await shot(page, "fileDitarik");
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File(["x"], "faq.md"));
    document.querySelector("main input[type=file]")!.parentElement!.dispatchEvent(new DragEvent("dragleave", { bubbles: true, dataTransfer: data }));
  });
  await page.locator("input[type=file]").setInputFiles(["faq.md", "katalog.md", "pengiriman-dan-retur.md"].map((f) => `evals/docs/${f}`));
  const seen = new Set<string>();
  for (const until = Date.now() + 90_000; Date.now() < until; ) {
    const png = await page.screenshot({ caret: "hide" });
    const hash = createHash("sha1").update(png).digest("hex");
    if (!seen.has(hash)) {
      seen.add(hash);
      const name = `unggah-${String(seen.size - 1).padStart(2, "0")}`;
      (seqs.unggah ??= { box: { x: 0, y: 0, w: SIZE.width, h: SIZE.height }, frames: [] }).frames.push(await save(name, png));
    }
    if ((await main.getByText("Siap", { exact: true }).count()) === 3) break;
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(300);
  await shot(page, "fileSiap");
  await box("barisFaq", main.getByRole("row").nth(1));

  // 3. Persona
  await db.update(persona).set({ botName: "", greeting: "Halo Kak, saya Sari. Mau tanya apa soal Kopi Sinar Pagi?", fallbackMessage: "Maaf Kak, saya belum menemukan jawabannya.", contact: "WhatsApp 0812-0000-1234" }).where(eq(persona.projectId, projectId));
  await page.goto(`${base}/persona`);
  await page.waitForLoadState("networkidle");
  await shot(page, "persona");
  const nama = page.getByLabel("Nama bot"), peran = page.getByLabel("Peran dan instruksi");
  await box("namaBot", nama);
  await typing(page, "ketikNama", nama, "Sari", nama.locator("xpath=ancestor::form[1]"));
  await box("peran", peran);
  await typing(page, "ketikPeran", peran, "Sapa pelanggan dengan Kak. Jawab singkat dan ramah.", nama.locator("xpath=ancestor::form[1]"));
  await shot(page, "personaIsi");
  const model = page.getByRole("button", { name: /^Model AI/ });
  await box("model", model);
  await model.click();
  await page.waitForTimeout(300);
  await shot(page, "modelBuka");
  await box("modelPilih", page.getByRole("button", { name: /^Claude Haiku 5\.5/ }).last());
  await page.keyboard.press("Escape");
  const simpan = page.getByRole("button", { name: "Simpan" });
  await box("simpan", simpan);
  await simpan.click();
  await page.getByText("Semua perubahan tersimpan").waitFor();
  await page.waitForTimeout(300);
  await shot(page, "personaSimpan");

  // 4. Playground
  await page.goto(`${base}/playground`);
  await page.waitForLoadState("networkidle");
  await shot(page, "playground");
  const composer = page.locator("form").last(), tulis = page.getByLabel("Tulis pertanyaan"), log = page.getByRole("log");
  await box("composer", composer);
  await box("log", log);
  const ask = async (key: string, question: string) => {
    for (const name of Object.keys(seqs)) if (name.startsWith(key)) delete seqs[name];
    await typing(page, `${key}Ketik`, tulis, question, composer);
    await box("kirim", page.getByRole("button", { name: "Kirim" }));
    await page.keyboard.press("Enter");
    await log.getByText("Sedang mencari jawaban").waitFor();
    await shot(page, `${key}Cari`);
    await page.getByRole("button", { name: "Kirim" }).waitFor({ timeout: 60_000 });
    await page.waitForTimeout(500);
    if (await log.getByText("jawaban gagal dibuat").count()) return false;
    const bubble = log.locator("div.bg-wash").last();
    answers[key] = await bubble.innerText();
    await replay(page, `${key}Jawab`, log, bubble, "ul[aria-label='Sumber jawaban'], p.text-warn");
    await shot(page, `${key}Selesai`);
    return true;
  };
  // Layanan luar kadang gagal tersambung. Percakapan diulang dari awal supaya pesan galatnya tidak ikut terekam.
  for (let tries = 1; !((await ask("jam", "Hari Minggu buka jam berapa?")) && (await ask("cabang", "Ada cabang di Jakarta?")) && (await log.locator("p.text-warn").count())); tries++) {
    if (tries === 5) throw new Error("Model tidak menjawab setelah 5 kali.");
    await page.reload();
    await page.waitForLoadState("networkidle");
  }

  // 5. Pasang
  await page.goto(`${base}/pemasangan`);
  await page.waitForLoadState("networkidle");
  await shot(page, "pasang");
  const domain = page.getByLabel("Tambah domain");
  await box("domain", domain);
  await typing(page, "ketikDomain", domain, "kopisinarpagi.contoh", domain.locator("xpath=ancestor::form[1]"));
  await page.getByRole("button", { name: "Tambah domain" }).click();
  await main.getByText("https://kopisinarpagi.contoh").first().waitFor();
  await page.waitForLoadState("networkidle");
  await shot(page, "pasangDomain");
  const buat = page.getByRole("button", { name: "Buat kode pemasangan" });
  const block = page.getByLabel("HTML", { exact: true });
  await buat.scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollTo({ top: 420, behavior: "instant" }));
  await shot(page, "pasangSebelum");
  await box("buatKode", buat);
  await buat.click();
  await block.waitFor();
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => scrollTo({ top: 420, behavior: "instant" }));
  await page.waitForTimeout(300);
  await shot(page, "pasangKode");
  await box("kode", block);
  await box("salin", page.getByRole("button", { name: /^Salin/ }).first());
  const code = await block.innerText();

  // 6. Website pelanggan
  await db.update(project).set({ allowedOrigins: ["https://kopisinarpagi.contoh", SITE] }).where(eq(project.id, projectId));
  widget = code.replace("https://api.domainmu.com", API);
  const shop = await context.newPage();
  await shop.goto(SITE);
  const launcher = shop.getByRole("button", { name: /^Buka chat/ });
  await launcher.waitFor();
  await shop.waitForTimeout(300);
  await shot(shop, "toko");
  await box("ikonChat", launcher);
  await launcher.click();
  const panel = shop.getByRole("dialog"), chatLog = shop.getByRole("log"), isi = shop.getByLabel("Tulis pesan");
  await shop.waitForTimeout(400);
  await shot(shop, "tokoBuka");
  await box("panel", panel);
  for (let tries = 1; ; tries++) {
    delete seqs.gayoKetik;
    await typing(shop, "gayoKetik", isi, "Arabika Gayo 1 kilo berapa?", isi.locator("xpath=ancestor::form[1]"));
    await shop.keyboard.press("Enter");
    await chatLog.locator(".waiting").waitFor();
    await shot(shop, "gayoCari");
    await chatLog.locator(".waiting").waitFor({ state: "detached", timeout: 60_000 });
    const bubble = chatLog.locator(".bubble.bot").last();
    for (let before = ""; ; ) {
      await shop.waitForTimeout(1200);
      const now = await bubble.innerText().catch(() => "");
      if (now === before) break;
      before = now;
    }
    if (/320/.test(await bubble.innerText())) {
      answers.gayo = await bubble.innerText();
      await replay(shop, "gayoJawab", chatLog, bubble, "details, sup");
      await shot(shop, "gayoSelesai");
      break;
    }
    if (tries === 5) throw new Error("Widget tidak menjawab setelah 5 kali.");
    await shop.evaluate(() => (localStorage.clear(), sessionStorage.clear()));
    await shop.reload();
    await launcher.click();
  }

  // 7. Percakapan dan ringkasan
  for (const [name, path] of [["percakapan", `${base}/percakapan`], ["ringkasan", "/ringkasan"]] as const) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
    await shot(page, name);
  }

  await writeFile(join(root, "video/rekam/rekaman.json"), JSON.stringify({ size: SIZE, shots, boxes, seqs, answers }, null, 1));
} finally {
  await browser.close();
  if (projectId) await createVectors(loadEnv(), db).deleteProject({ projectId, workspaceId }).then(() => console.log("vektor contoh dihapus"), (e) => console.error("VEKTOR BELUM TERHAPUS", projectId, e));
  for (const child of children) child.kill();
  site.close();
  await pool.end();
  await rm(folder, { recursive: true, force: true });
  console.log(`${count} gambar, ${(bytes / 1e6).toFixed(1)} MB`, answers);
}
