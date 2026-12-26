import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { promisify } from "node:util";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const SITE = "http://localhost:5501";
const STRANGER = "http://localhost:5502";
const servers: Server[] = [];
/** Email yang dikirim lewat Resend tiruan. */
const inbox: { to: string; subject: string; text: string }[] = [];
let snippet = "";
let tagManagerSnippet = "";

/** Website pelanggan: halaman contoh dengan potongan kode dari dashboard, disajikan dari origin lain. */
test.beforeAll(async () => {
  const template = await readFile("examples/website.html", "utf8");
  for (const origin of [SITE, STRANGER]) {
    const server = createServer((req, res) => {
      res.setHeader("content-type", "text/html; charset=utf-8");
      res.end(template.replace(/<script src=.*<\/script>/, () => (req.url === "/tag-manager" ? tagManagerSnippet : snippet)));
    });
    await new Promise<void>((done) => server.listen(Number(new URL(origin).port), done));
    servers.push(server);
  }
  const resend = createServer(async (req, res) => {
    let raw = "";
    for await (const part of req) raw += part;
    inbox.push(JSON.parse(raw));
    res.end("{}");
  });
  await new Promise<void>((done) => resend.listen(5504, done));
  servers.push(resend);
});
test.afterAll(() => {
  for (const server of servers) server.close();
});

/** Tautan di email terakhir untuk alamat dan judul itu. */
async function mailedLink(to: string, subject: string): Promise<string> {
  const find = () => inbox.findLast((mail) => mail.to === to && mail.subject === subject);
  await expect.poll(find, { message: `${subject} untuk ${to}` }).toBeTruthy();
  return /https?:\S+/.exec(find()!.text)![0];
}

async function expectAccessible(page: Page, ...skip: string[]) {
  // Next mengosongkan judul 10-30 md saat memperbarui halaman. Judul tetap wajib ada, tetapi dicek dengan menunggu.
  await expect.soft(page).toHaveTitle(/\S/);
  // Dropdown memudar masuk, dan warna di tengah gerakan bukan warna sebenarnya.
  // Kerangka berdenyut tanpa akhir, jadi ditunggu sampai hilang lebih dulu.
  await expect(page.locator(".bones")).toHaveCount(0);
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map((a) => a.finished),
    ),
  );
  // Aturan kontras WCAG 1.4.3 tidak berlaku untuk nama merek.
  const axe = new AxeBuilder({ page })
    .exclude("[data-logotype]")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .disableRules(["document-title", ...skip]);
  const { violations } = await axe.analyze();
  const found = violations.flatMap((v) =>
    v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 200)} (${[...n.any, ...n.all, ...n.none].map((c) => c.message).join("; ")})`),
  );
  expect.soft(found).toEqual([]);
}

test("dari daftar sampai chat di website pelanggan", async ({ page, context }) => {
  // Satu alur utuh dengan belasan pemeriksaan aksesibilitas: sekitar 45 detik, dan lebih lama di laptop yang sibuk.
  test.setTimeout(120_000);
  await page.goto("/daftar");
  await expectAccessible(page);
  await page.getByLabel("Nama", { exact: true }).fill("Rani Pratama");
  await page.getByLabel("Email").fill("rani@contoh.test");
  await page.getByLabel("Kata sandi").fill("sandi-uji-e2e");
  await page.getByRole("button", { name: "Buat akun" }).click();
  // Permintaan pertama ke server yang baru menyala.
  await expect(page.getByRole("heading", { name: "Cek emailmu" })).toBeFocused({ timeout: 15_000 });
  await expect(page.getByRole("main")).toContainText("rani@contoh.test");
  await expectAccessible(page);
  await page.goto("/ringkasan");
  await expect(page).toHaveURL(/\/masuk/);
  await page.goto(await mailedLink("rani@contoh.test", "Verifikasi emailmu di Knobase"));
  await page.waitForURL("**/ringkasan");
  await expect(page.getByRole("heading", { name: "Mulai dari satu project" })).toBeVisible();
  await expectAccessible(page);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

  await page.getByRole("button", { name: "Project baru" }).first().click();
  await page.getByLabel("Nama project").fill("Kopi Sinar Pagi");
  await page.getByRole("button", { name: "Buat project" }).click();
  await page.waitForURL("**/file");
  const project = page.url().replace(/\/file$/, "");

  await test.step("file diproses sampai siap", async () => {
    await page.locator("input[type=file]").setInputFiles("evals/docs/faq.md");
    await expect(page.getByRole("row", { name: /faq\.md/ })).toContainText("Siap", { timeout: 20_000 });
    await expectAccessible(page);
  });

  await test.step("persona berlaku di playground", async () => {
    await page.goto(`${project}/persona`);
    await page.getByRole("button", { name: "Model AI: Claude Haiku 5.5" }).click();
    // Baris di tepi daftar yang bisa digulir terpotong separuh, dan axe menghitungnya terlalu kecil.
    await expectAccessible(page, "target-size");
    await page.getByRole("button", { name: "Model lain" }).click();
    await expectAccessible(page, "target-size");
    await page.getByRole("button", { name: /^Qwen3\.8 Flash/ }).click();
    const picker = page.getByRole("button", { name: "Model AI: Qwen3.8 Flash" });
    await expect(picker).toBeVisible();
    await expect(page.getByText("Ada perubahan yang belum disimpan")).toBeVisible();
    const avatar = page.getByRole("radio", { name: "Robot headset" });
    await expect(page.getByRole("radio", { name: "Robot antena" })).toBeChecked();
    await page.getByRole("radio", { name: "Robot antena" }).press("ArrowRight");
    await expect(avatar).toBeChecked();
    await page.getByLabel("Nama bot").fill("Sari");
    await page.getByLabel("Kalimat saat tidak tahu").fill("Waduh, Sari belum tahu soal itu.");
    await page.getByRole("button", { name: "Simpan" }).click();
    await expect(page.getByText("Semua perubahan tersimpan")).toBeVisible();
    await expectAccessible(page);
    await page.reload();
    await expect(picker).toBeVisible();
    await expect(avatar).toBeChecked();

    // Halaman yang baru dibuka tersimpan 30 detik di browser, tetapi tidak boleh menampilkan isi sebelum disimpan.
    const menu = page.getByRole("navigation", { name: "Menu project" }).filter({ visible: true });
    await menu.getByRole("link", { name: "Playground" }).click();
    await expect(page.getByRole("heading", { name: "Sari" })).toBeVisible();
    await menu.getByRole("link", { name: "Persona" }).click();
    await page.getByLabel("Nama bot").fill("Sari Baru");
    await page.getByRole("button", { name: "Simpan" }).click();
    await expect(page.getByText("Semua perubahan tersimpan")).toBeVisible();
    await menu.getByRole("link", { name: "Playground" }).click();
    await expect(page.getByRole("heading", { name: "Sari Baru" })).toBeVisible();
    await menu.getByRole("link", { name: "Persona" }).click();
    await page.getByLabel("Nama bot").fill("Sari");
    await page.getByRole("button", { name: "Simpan" }).click();
    await expect(page.getByText("Semua perubahan tersimpan")).toBeVisible();

    await page.goto(`${project}/playground`);
    const input = page.getByLabel("Tulis pertanyaan");
    await input.fill("Boleh bawa kucing ke kedai?");
    await input.press("Enter");
    const log = page.getByRole("log");
    await expect(log).toContainText("teras");
    await expect(log.getByRole("list", { name: "Sumber jawaban" })).toContainText("faq.md");
    await input.fill("Siapa presiden pertama Indonesia?");
    await input.press("Enter");
    await expect(log).toContainText("Waduh, Sari belum tahu soal itu.");
    // Yang menggulir hanya isi percakapan; kotak ketik selalu di layar.
    for (const size of [{ width: 1366, height: 620 }, { width: 375, height: 667 }]) {
      await page.setViewportSize(size);
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
      await expect(input).toBeInViewport({ ratio: 1 });
      expect(await log.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(true);
    }
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(page.getByText("2 / 500").filter({ visible: true })).toBeVisible();
    await expectAccessible(page);

    // Model di playground hanya percobaan: dikirim bersama pesan, tidak mengganti yang tersimpan.
    await picker.click();
    await page.getByRole("button", { name: /^Claude Haiku 5\.5/ }).click();
    await expect(page.getByText("Kamu sedang mencoba Claude Haiku 5.5. Pelanggan tetap dijawab Qwen3.8 Flash")).toBeVisible();
    await expectAccessible(page);
    const sent = page.waitForRequest((request) => request.url().endsWith("/playground") && request.method() === "POST");
    await input.fill("Boleh bawa kucing ke kedai?");
    await input.press("Enter");
    expect((await sent).postDataJSON()).toMatchObject({ modelId: "claude-haiku-5-5" });
    await expect(page.getByText("3 / 500").filter({ visible: true })).toBeVisible();
    await page.reload();
    await expect(picker).toBeVisible();

    await page.getByRole("button", { name: "Atur hasil jawaban" }).click();
    const toggle = page.getByRole("switch", { name: "Tampilkan sumber jawaban" });
    await expect(toggle).toBeChecked();
    await expectAccessible(page);
    await toggle.click();
    const tone = page.getByRole("combobox", { name: "Gaya bahasa" });
    await tone.click();
    await expectAccessible(page);
    await page.getByRole("option", { name: "Formal" }).click();
    await expect(tone).toHaveText("Formal");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await tone.press("ArrowDown");
    await tone.press("s");
    await tone.press("Enter");
    await expect(tone).toHaveText("Santai");
    // Escape hanya menutup daftarnya, bukan panel di belakangnya.
    await tone.press("Enter");
    await tone.press("Escape");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(toggle).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.reload();
    await input.fill("Boleh bawa kucing ke kedai?");
    await input.press("Enter");
    await expect(log).toContainText("teras");
    await expect(page.getByText("4 / 500").filter({ visible: true })).toBeVisible();
    await expect(log.getByRole("list", { name: "Sumber jawaban" })).toHaveCount(0);
    await page.getByRole("button", { name: "Atur hasil jawaban" }).click();
    await expect(toggle).not.toBeChecked();
    await expect(tone).toHaveText("Santai");
    await toggle.click();
    await page.waitForLoadState("networkidle");
  });

  await test.step("domain dan key menghasilkan kode pemasangan", async () => {
    await page.goto(`${project}/pemasangan`);
    await page.getByLabel("Tambah domain").fill("localhost:5501/halaman");
    await page.getByRole("button", { name: "Tambah domain" }).click();
    await expect(page.getByRole("button", { name: `Hapus ${SITE}` })).toBeVisible();
    await page.getByRole("button", { name: "Buat kode pemasangan" }).click();
    snippet = await page.getByLabel("HTML", { exact: true }).innerText();
    expect(snippet).toMatch(/^<script src="http:\/\/localhost:(4100|3101)\/widget\.js" data-project="[\w-]{36}" data-key="pk_[\w-]{32}" async><\/script>$/);
    await page.getByRole("tab", { name: "Tag Manager" }).click();
    tagManagerSnippet = await page.getByLabel("Custom HTML", { exact: true }).innerText();
    await page.getByRole("button", { name: "Tutup pratinjau chat" }).click();
    await expect(page.getByRole("group", { name: "Contoh chat dengan Sari" })).toHaveCount(0);
    await page.getByRole("button", { name: "Buka pratinjau chat" }).click();
    await expect(page.getByRole("group", { name: "Contoh chat dengan Sari" })).toBeVisible();
    await page.getByText("Kelola key publik").click();
    await expect(page.getByRole("row", { name: /Website utama/ })).toBeVisible();
    // Tab yang tergulir sebagian ke bawah header tetap akan terhitung terlalu kecil.
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await expectAccessible(page);
  });

  await test.step("pengunjung mengobrol lewat widget di domain terdaftar", async () => {
    const site = await context.newPage();
    await site.goto(SITE);
    const launcher = site.getByRole("button", { name: "Buka chat dengan Sari" });
    await expect(launcher).toHaveCSS("border-top-width", "0px");
    await launcher.click();
    const avatar = site.getByRole("dialog").locator("header img");
    await expect(avatar).toHaveAttribute("src", /\/avatar\/robot-2\.webp$/);
    await expect.poll(() => avatar.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(256);
    await expectAccessible(site);
    const input = site.getByLabel("Tulis pesan");
    await expect(input).toBeFocused();
    await input.fill("Boleh bawa kucing ke kedai?");
    await input.press("Enter");
    await expect(site.getByRole("log")).toContainText("teras");
    await site.reload();
    await launcher.click();
    await expect(site.getByRole("log")).toContainText("teras");
    await input.press("Escape");
    await expect(launcher).toBeFocused();
    await site.goto(`${SITE}/tag-manager`);
    await expect(launcher).toBeVisible();
    await site.close();
    // Pengunjung kembali di tab baru.
    const later = await context.newPage();
    await later.goto(SITE);
    await later.getByRole("button", { name: "Buka chat dengan Sari" }).click();
    await expect(later.getByRole("log")).toContainText("teras");
    await later.close();
  });

  await test.step("domain yang tidak terdaftar ditolak", async () => {
    const stranger = await context.newPage();
    const rejected = stranger.waitForEvent("console", (m) => m.text().includes("belum diizinkan"));
    await stranger.goto(STRANGER);
    await rejected;
    await expect(stranger.getByRole("button", { name: /Buka chat/ })).toHaveCount(0);
    await stranger.close();
  });

  await test.step("percakapan tercatat, yang tidak terjawab bisa disaring", async () => {
    await page.goto(`${project}/percakapan`);
    await expect(page.getByRole("row", { name: /Website/ })).toContainText("Boleh bawa kucing ke kedai?");
    await expectAccessible(page);
    await page.getByRole("link", { name: "Tidak terjawab", exact: true }).click();
    await expect(page.getByRole("row", { name: /Website/ })).toHaveCount(0);
    await page.getByRole("link", { name: /1 tidak terjawab/ }).click();
    await expect(page.getByText("Jawabannya tidak ada di file project ini.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Buka File" })).toHaveAttribute("href", new RegExp("/projects/[^/]+/file$"));
    await expectAccessible(page);
    await page.goto(`${project}/pemasangan`);
    await expect(page.getByText("Widget sudah terpasang")).toBeVisible();
    await expectAccessible(page);
  });

  await test.step("ringkasan menghitung semuanya, dan project bisa dicari dari halaman mana pun", async () => {
    await page.goto("/ringkasan");
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: /Boleh bawa kucing ke kedai\?.*Website/ })).toBeVisible();
    await expect(main.getByRole("link", { name: /faq\.md.*siap/ })).toBeVisible();
    await expect(main.getByRole("row").last()).toHaveText(/\S+35$/);
    // Widgetnya sudah terpasang, jadi tidak ditawarkan lagi.
    await expect(main.getByRole("link", { name: "Ambil kodenya" })).toHaveCount(0);
    await expectAccessible(page);
    await main.getByRole("link", { name: /tidak terjawab di Kopi Sinar Pagi/ }).click();
    await page.waitForURL("**/percakapan?tampil=tidak-terjawab");

    const search = page.getByLabel("Cari project");
    await search.fill("teh");
    await search.press("Enter");
    await page.waitForURL("**/projects?cari=teh");
    await expect(page.getByRole("heading", { name: "Tidak ada yang cocok" })).toBeVisible();
    await page.getByLabel("Cari project").fill("sinar");
    await expect(page.getByRole("link", { name: "Kopi Sinar Pagi" })).toBeVisible();
    await expectAccessible(page);
    for (const path of ["/pemakaian", "/pengaturan", "/bantuan"]) {
      await page.goto(path);
      await expectAccessible(page);
    }
  });

  await test.step("WhatsApp dan Instagram ditandai segera hadir, dan keempat jalur muat di HP", async () => {
    await page.goto(`${project}/pemasangan`);
    const paths = page.getByRole("navigation", { name: "Cara memakai chatbot" });
    for (const name of ["WhatsApp", "Instagram"]) {
      await paths.getByRole("link", { name }).click();
      await expect(page.getByRole("heading", { name: `${name} segera hadir` })).toBeVisible();
      await expect(paths.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
      await expectAccessible(page);
    }
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByRole("link", { name: "Pasang di website dulu" }).click();
    await expect(page.getByText("Widget sudah terpasang")).toBeVisible();
  });

  await test.step("menu langsung menampilkan kerangka selama data dibaca", async () => {
    // Memperlambat hanya isi halaman, bukan prapemuatan kerangkanya.
    await page.route("**/*_rsc=*", async (route) => {
      if (!route.request().headers()["next-router-prefetch"]) await new Promise((done) => setTimeout(done, 1500));
      await route.continue();
    });
    await page.goto("/ringkasan");
    await expect(page.locator(".bones")).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    const started = Date.now();
    await page.getByRole("link", { name: "Pemakaian", exact: true }).filter({ visible: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pemakaian");
    await expect(page.getByRole("main").getByText("Memuat")).toBeAttached();
    expect(Date.now() - started).toBeLessThan(1200);
    await expect(page.getByText("kredit terpakai bulan ini")).toBeVisible();
    await expect(page.locator(".bones")).toHaveCount(0);
    await page.unroute("**/*_rsc=*");
  });

  await test.step("contoh kode di dokumentasi API jalan apa adanya, dan perintah AI tidak memuat key", async () => {
    await page.goto(`${project}/pemasangan`);
    await page.getByRole("link", { name: /Ngoding sendiri/ }).click();
    await page.getByRole("button", { name: "Buat key rahasia" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Nama key").fill("Server produksi");
    await dialog.getByRole("button", { name: "Buat key" }).click();
    const secret = await dialog.getByText(/^sk_/).innerText();
    await dialog.getByRole("button", { name: "Selesai" }).click();
    await expect(page.getByRole("row", { name: /Server produksi/ })).toBeVisible();
    await expect(page.getByText(secret)).toHaveCount(0);

    await page.getByRole("tab", { name: "JavaScript" }).click();
    const code = await page.getByLabel("Contoh JavaScript", { exact: true }).innerText();
    const { stdout } = await promisify(execFile)(process.execPath, ["--input-type=module", "-e", code], {
      env: { ...process.env, KNOBASE_SECRET_KEY: secret },
    });
    const [conversationId] = /[\w-]{36}\s*$/.exec(stdout) ?? [];
    expect(conversationId).toBeTruthy();

    const endpoint = await page.getByLabel("Endpoint, metode POST", { exact: true }).innerText();
    const ask = (body: object, key = secret) =>
      fetch(endpoint, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify(body) });
    const documented = JSON.parse(await page.getByLabel("Contoh balasan", { exact: true }).innerText());
    const reply = await (await ask({ message: "Boleh bawa kucing ke kedai?", conversationId: conversationId?.trim(), stream: false })).json();
    expect(Object.keys(reply).sort()).toEqual(Object.keys(documented).sort());
    expect(Object.keys(reply.sources[0]).sort()).toEqual(Object.keys(documented.sources[0]).sort());
    expect(await (await ask({ message: "Boleh bawa kucing ke kedai?" })).text()).toMatch(/^event: delta\ndata: \{"text":[\s\S]*event: sources\n[\s\S]*event: done\n/);
    expect(await (await ask({ message: "Halo" }, "sk_salah")).json()).toEqual(JSON.parse(await page.getByLabel("Contoh galat", { exact: true }).innerText()));

    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: "Salin perintah" }).click();
    await expect(page.getByRole("button", { name: "Tersalin" })).toBeVisible();
    const prompt = await page.evaluate(() => navigator.clipboard.readText());
    expect(prompt).toContain(`POST ${endpoint}`);
    expect(prompt).toContain("KNOBASE_SECRET_KEY");
    expect(prompt).not.toContain(secret);
    expect(prompt).not.toMatch(/[ps]k_[\w-]{32}/);
    await page.getByText("Lihat isi perintah").click();
    await expectAccessible(page);
  });
});

test("halaman depan bisa dijelajahi dan mengarah ke pendaftaran", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chatbot AI yang menjawab dari file bisnismu");
  await expectAccessible(page);

  const manifest = await (await page.request.get("/manifest.webmanifest")).json();
  const icons = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
  expect(icons).toHaveLength(3);
  for (const src of [...icons, ...manifest.icons.map((icon: { src: string }) => icon.src)]) {
    const icon = await page.request.get(src);
    expect(icon.headers()["content-type"], src).toMatch(/^image\//);
  }

  await page.getByRole("tab", { name: "File" }).press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Persona" })).toBeFocused();
  for (const [tab, heading] of [
    ["Persona", "Atur cara bot bicara"],
    ["Playground", "Coba dulu sebelum pelanggan bertanya"],
    ["Pasang", "Pasang di websitemu"],
  ] as const) {
    await page.getByRole("tab", { name: tab }).click();
    await expect(page.getByRole("tabpanel")).toHaveCount(1);
    await expect(page.getByRole("tabpanel").getByRole("heading", { name: heading })).toBeVisible();
    await expectAccessible(page);
  }

  const answer = page.getByText("Tidak. Untuk memasang di website");
  await expect(answer).toBeHidden();
  await page.getByText("Perlu bisa koding?").click();
  await expect(answer).toBeVisible();
  // Di tengah halaman, menu yang ikut menggulir bisa kebetulan menutupi sebagian tombol.
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectAccessible(page);

  for (const width of [1024, 360]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await page.getByRole("button", { name: "Buka menu" }).click();
  await page.getByRole("link", { name: "Developer" }).first().click();
  await expect(page.getByRole("heading", { name: "Satu endpoint untuk tiap project" })).toBeInViewport();
  await page.getByRole("banner").getByRole("link", { name: "Coba gratis" }).click();
  await expect(page).toHaveURL(/\/daftar/);
});

test("halaman publik bisa ditemukan mesin pencari, dashboard dan halaman bertoken tidak", async ({ page }) => {
  const robots = await (await page.request.get("/robots.txt")).text();
  expect(robots).toMatch(/Sitemap: https?:\/\/\S+\/sitemap\.xml/);
  expect(robots).not.toMatch(/Disallow: \/\s*$/m);

  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  const paths = [...sitemap.matchAll(/<loc>(.+?)<\/loc>/g)].map(([, url]) => new URL(url!).pathname);
  expect(paths).toEqual(["/", "/chatbot-rag", "/jasa-pembuatan-chatbot"]);

  const titles = new Set<string>();
  for (const path of paths) {
    await page.goto(path);
    titles.add(await page.title());
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    expect(new URL((await page.locator('link[rel="canonical"]').getAttribute("href"))!).pathname).toBe(path);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", await page.title());
    const description = (await page.locator('meta[name="description"]').getAttribute("content"))!;
    expect(description.length, path).toBeLessThanOrEqual(160);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", description);
    const image = new URL((await page.locator('meta[property="og:image"]').getAttribute("content"))!);
    expect((await page.request.get(image.pathname + image.search)).headers()["content-type"]).toBe("image/png");
    await expectAccessible(page);
    for (const width of [1024, 360]) {
      await page.setViewportSize({ width, height: 740 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} ${width}`).toBe(width);
    }
  }
  expect(titles.size).toBe(paths.length);

  await page.goto("/");
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(data["@graph"].map((item: { "@type": string }) => item["@type"])).toEqual(["Organization", "WebSite", "SoftwareApplication"]);

  for (const path of ["/lupa-sandi", "/atur-ulang-sandi?token=uji", "/verifikasi?error=TOKEN_EXPIRED"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
});

test("halaman project meminta masuk lebih dulu", async ({ page }) => {
  await page.goto("/projects");
  await expect(page).toHaveURL(/\/masuk/);
  await expectAccessible(page);
  for (const path of ["/masuk", "/daftar", "/lupa-sandi", "/atur-ulang-sandi?token=uji", "/verifikasi?error=TOKEN_EXPIRED"]) {
    await page.goto(path);
    for (const [width, height] of [[1440, 780], [1280, 580], [1024, 700], [390, 750], [360, 560]] as const) {
      await page.setViewportSize({ width, height });
      expect(await page.evaluate(() => document.documentElement.scrollHeight), `${path} ${width}x${height}`).toBe(height);
    }
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/masuk");
  await page.getByLabel("Email").fill("bukan@contoh.test");
  await page.getByLabel("Kata sandi").fill("sandi-yang-salah");
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expectAccessible(page);
});

test("lupa kata sandi: tautan di email mengganti kata sandi dan hanya berlaku sekali", async ({ page, baseURL }) => {
  const email = "sari@contoh.test";
  await page.request.post("/api/auth/sign-up/email", { data: { name: "Sari", email, password: "sandi-lama-e2e" }, headers: { origin: baseURL! } });

  await page.goto("/masuk");
  await page.getByRole("link", { name: "Lupa kata sandi?" }).click();
  await expect(page.getByRole("heading", { name: "Lupa kata sandi" })).toBeVisible();
  await expectAccessible(page);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Kirim tautan" }).click();
  await expect(page.getByRole("heading", { name: "Cek emailmu" })).toBeFocused();
  await expectAccessible(page);

  const link = await mailedLink(email, "Atur ulang kata sandi Knobase");
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Buat kata sandi baru" })).toBeVisible();
  await expectAccessible(page);
  const form = page.url();
  await page.getByLabel("Kata sandi baru").fill("sandi-baru-e2e");
  await page.getByRole("button", { name: "Simpan kata sandi" }).click();
  await expect(page.getByRole("heading", { name: "Kata sandi diganti" })).toBeFocused();
  await expectAccessible(page);

  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Tautan tidak berlaku" })).toBeVisible();
  await page.goto(form);
  await page.getByLabel("Kata sandi baru").fill("sandi-ketiga-e2e");
  await page.getByRole("button", { name: "Simpan kata sandi" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("sudah dipakai atau kedaluwarsa");
  await expect(page.getByRole("link", { name: "Minta tautan baru" })).toBeVisible();

  await page.goto("/masuk");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill("sandi-baru-e2e");
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL("**/ringkasan");
});

test("kiriman terlalu besar ditolak sebelum dibaca, juga tanpa content-length", async ({ page, context, baseURL }) => {
  const account = { name: "Budi", email: "budi@contoh.test", password: "sandi-uji-e2e" };
  const joined = await page.request.post("/api/auth/sign-up/email", { data: account, headers: { origin: baseURL! } });
  expect(joined.ok()).toBe(true);
  await page.request.get(await mailedLink(account.email, "Verifikasi emailmu di Knobase"));
  const cookie = (await context.cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
  const send = (path: string, body: BodyInit) =>
    fetch(`${baseURL}/api/projects/00000000-0000-4000-8000-000000000000/${path}`, {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body,
      duplex: "half",
    } as RequestInit);
  const chunked = () => new Response("{}").body!;
  expect((await send("documents", chunked())).status).toBe(413);
  expect((await send("playground", chunked())).status).toBe(413);
  expect((await send("playground", JSON.stringify({ message: "a".repeat(200_000) }))).status).toBe(413);
  expect((await send("playground", JSON.stringify({ message: "Halo" }))).status).toBe(200);
});

test("penjadwal hanya jalan dengan kuncinya", async ({ request }) => {
  expect((await request.get("/api/cron")).status()).toBe(401);
  expect((await request.get("/api/cron", { headers: { authorization: "Bearer salah" } })).status()).toBe(401);
  expect((await request.get("/api/cron", { headers: { authorization: "Bearer rahasia-uji" } })).status()).toBe(200);
});
