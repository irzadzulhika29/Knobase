import { readFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const SITE = "http://localhost:5501";
const STRANGER = "http://localhost:5502";
const servers: Server[] = [];
let snippet = "";

/** Website pelanggan: halaman contoh dengan potongan kode dari dashboard, disajikan dari origin lain. */
test.beforeAll(async () => {
  const template = await readFile("examples/website.html", "utf8");
  for (const origin of [SITE, STRANGER]) {
    const server = createServer((_, res) => {
      res.setHeader("content-type", "text/html; charset=utf-8");
      res.end(template.replace(/<script src=.*<\/script>/, snippet));
    });
    await new Promise<void>((done) => server.listen(Number(new URL(origin).port), done));
    servers.push(server);
  }
});
test.afterAll(() => {
  for (const server of servers) server.close();
});

async function expectAccessible(page: Page) {
  // Next mengosongkan judul 10-30 md saat memperbarui halaman. Judul tetap wajib ada, tetapi dicek dengan menunggu.
  await expect.soft(page).toHaveTitle(/\S/);
  // Aturan kontras WCAG 1.4.3 tidak berlaku untuk nama merek.
  const axe = new AxeBuilder({ page })
    .exclude("[data-logotype]")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .disableRules("document-title");
  const { violations } = await axe.analyze();
  const found = violations.flatMap((v) =>
    v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 200)} (${[...n.any, ...n.all, ...n.none].map((c) => c.message).join("; ")})`),
  );
  expect.soft(found).toEqual([]);
}

test("dari daftar sampai chat di website pelanggan", async ({ page, context }) => {
  await page.goto("/daftar");
  await expectAccessible(page);
  await page.getByLabel("Nama", { exact: true }).fill("Rani Pratama");
  await page.getByLabel("Email").fill("rani@contoh.test");
  await page.getByLabel("Kata sandi").fill("sandi-uji-e2e");
  await page.getByRole("button", { name: "Buat akun" }).click();
  await page.waitForURL("**/projects");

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
    await page.getByLabel("Nama bot").fill("Sari");
    await page.getByLabel("Kalimat saat tidak tahu").fill("Waduh, Sari belum tahu soal itu.");
    await page.getByRole("button", { name: "Simpan" }).click();
    await expect(page.getByText("Semua perubahan tersimpan")).toBeVisible();
    await expectAccessible(page);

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
    await expect(page.getByText("2 / 500").filter({ visible: true })).toBeVisible();
    await expectAccessible(page);
  });

  await test.step("domain dan key menghasilkan kode pemasangan", async () => {
    await page.goto(`${project}/pemasangan`);
    await page.getByLabel("Tambah domain").fill("localhost:5501/halaman");
    await page.getByRole("button", { name: "Tambah domain" }).click();
    await expect(page.getByRole("button", { name: `Hapus ${SITE}` })).toBeVisible();
    await page.getByRole("button", { name: "Buat key" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Nama key").fill("Website utama");
    await dialog.getByRole("button", { name: "Buat key" }).click();
    await dialog.getByRole("button", { name: "Selesai" }).click();
    snippet = await page.getByLabel("HTML", { exact: true }).innerText();
    expect(snippet).toMatch(/^<script src="http:\/\/localhost:4100\/widget\.js" data-project="[\w-]{36}" data-key="pk_[\w-]{32}" async><\/script>$/);
    await expectAccessible(page);
  });

  await test.step("pengunjung mengobrol lewat widget di domain terdaftar", async () => {
    const site = await context.newPage();
    await site.goto(SITE);
    const launcher = site.getByRole("button", { name: "Buka chat dengan Sari" });
    await expect(launcher).toHaveCSS("border-top-width", "0px");
    await launcher.click();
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
    await site.close();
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
    await expectAccessible(page);
    await page.goto(`${project}/channel`);
    await expect(page.getByText("Terpasang")).toBeVisible();
    await expectAccessible(page);
  });
});

test("halaman project meminta masuk lebih dulu", async ({ page }) => {
  await page.goto("/projects");
  await expect(page).toHaveURL(/\/masuk/);
});

test("kiriman terlalu besar ditolak sebelum dibaca, juga tanpa content-length", async ({ page, context, baseURL }) => {
  const account = { name: "Budi", email: "budi@contoh.test", password: "sandi-uji-e2e" };
  const joined = await page.request.post("/api/auth/sign-up/email", { data: account, headers: { origin: baseURL! } });
  expect(joined.ok()).toBe(true);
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
