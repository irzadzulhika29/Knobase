import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { eq } from "drizzle-orm";
import { afterAll, expect, test } from "vitest";
import { createAuth } from "../src/auth.ts";
import { session, user } from "../src/db/schema/index.ts";
import { createMailer, type Mail } from "../src/email.ts";
import { parseEnv } from "../src/env.ts";
import { testDb } from "./helpers.ts";

const { db } = testDb();
const SITE = "http://localhost:3001";
const secret = "rahasia-khusus-tes-minimal-32-karakter";

function setup() {
  const inbox: (Mail & { to: string })[] = [];
  const auth = createAuth(db, { secret, baseURL: SITE, mailer: { delivers: true, send: async (to, mail) => void inbox.push({ to, ...mail }) } });
  const email = `${randomUUID()}@contoh.test`;
  const open = (url: string) => auth.handler(new Request(url));
  const signUp = (password = "kata-sandi-uji") => auth.api.signUpEmail({ body: { name: "Sari", email, password } });
  const signIn = (password = "kata-sandi-uji") => auth.api.signInEmail({ body: { email, password } });
  const rows = () => db.select().from(user).where(eq(user.email, email));
  return { auth, inbox, email, open, signUp, signIn, rows };
}

test("akun baru harus membuka tautan verifikasi dulu, lalu langsung masuk", async () => {
  const { inbox, email, open, signUp, signIn, rows } = setup();
  expect((await signUp()).token).toBeNull();
  await expect(signIn()).rejects.toMatchObject({ body: { code: "EMAIL_NOT_VERIFIED" } });
  // Satu saat mendaftar, satu lagi saat mencoba masuk.
  expect(inbox.map((mail) => [mail.to, mail.button])).toEqual([[email, "Verifikasi email"], [email, "Verifikasi email"]]);

  const opened = await open(inbox[0]!.url);
  expect(opened.headers.get("location")).toBe("/verifikasi");
  expect(opened.headers.get("set-cookie")).toContain("session_token=");
  expect((await rows())[0]!.emailVerified).toBe(true);
  expect((await signIn()).token).toBeTruthy();

  const broken = await open(inbox[0]!.url.replace("token=", "token=x"));
  expect(broken.headers.get("location")).toBe("/verifikasi?error=INVALID_TOKEN");
});

test("atur ulang kata sandi: tautan sekali pakai, sesi lama dikeluarkan, email ikut terverifikasi", async () => {
  const { auth, inbox, email, open, signUp, signIn, rows } = setup();
  await signUp();
  await open(inbox[0]!.url);
  const { id } = (await rows())[0]!;
  expect(await db.select().from(session).where(eq(session.userId, id))).toHaveLength(1);
  await db.update(user).set({ emailVerified: false }).where(eq(user.id, id));

  await auth.api.requestPasswordReset({ body: { email } });
  const page = new URL((await open(inbox.at(-1)!.url)).headers.get("location")!, SITE);
  expect(page.pathname).toBe("/atur-ulang-sandi");
  const body = { token: page.searchParams.get("token")!, newPassword: "kata-sandi-baru" };
  await auth.api.resetPassword({ body });
  expect(await db.select().from(session).where(eq(session.userId, id))).toHaveLength(0);
  await expect(signIn()).rejects.toMatchObject({ body: { code: "INVALID_EMAIL_OR_PASSWORD" } });
  expect((await signIn("kata-sandi-baru")).user.emailVerified).toBe(true);
  await expect(auth.api.resetPassword({ body })).rejects.toMatchObject({ body: { code: "INVALID_TOKEN" } });
});

test("balasan tidak membedakan email yang terdaftar, dan kiriman per akun dibatasi", async () => {
  const { auth, inbox, email, open, signUp, rows } = setup();
  const reset = (to: string) => auth.api.requestPasswordReset({ body: { email: to } });
  await signUp();
  await open(inbox[0]!.url);
  expect(await reset(email)).toEqual(await reset("tidak-ada@contoh.test"));

  // Mendaftar lagi tidak mengganti kata sandi, dan pemiliknya diberi tahu.
  expect((await signUp("sandi-orang-lain")).token).toBeNull();
  expect(inbox.at(-1)).toMatchObject({ to: email, button: "Masuk" });
  expect(await rows()).toHaveLength(1);

  for (let i = 0; i < 6; i++) await reset(email);
  expect(inbox).toHaveLength(5);
});

const env = (extra: Record<string, string> = {}) => parseEnv({ DATABASE_URL: "postgres://a:b@localhost:5433/x", BETTER_AUTH_SECRET: secret, ...extra });
const mail: Mail = { subject: "Halo", text: "Isi <b>", button: "Buka", url: "https://a.test/?x=1&y=2", note: "Catatan" };

test("Resend menerima pengirim, penerima, dan kedua bentuk isinya; penolakannya jelas", async () => {
  const calls: { path?: string; auth?: string; body: any }[] = [];
  const server = createServer(async (req, res) => {
    let raw = "";
    for await (const part of req) raw += part;
    calls.push({ path: req.url, auth: req.headers.authorization, body: JSON.parse(raw) });
    res.writeHead(calls.length === 1 ? 200 : 403, { "content-type": "application/json" });
    res.end(JSON.stringify({ message: "Domain belum diverifikasi" }));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  afterAll(() => void server.close());
  const RESEND_BASE_URL = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  const mailer = createMailer(env({ RESEND_API_KEY: "re_uji", EMAIL_FROM: "Knobase <halo@contoh.test>", RESEND_BASE_URL }))!;

  await mailer.send("sari@contoh.test", mail);
  expect(calls[0]).toMatchObject({ path: "/emails", auth: "Bearer re_uji", body: { from: "Knobase <halo@contoh.test>", to: "sari@contoh.test", subject: "Halo" } });
  expect(calls[0]!.body.text).toContain(mail.url);
  expect(calls[0]!.body.html).toContain('href="https://a.test/?x=1&#38;y=2"');
  expect(calls[0]!.body.html).not.toContain("<b>");
  await expect(mailer.send("sari@contoh.test", mail)).rejects.toThrow("403): Domain belum diverifikasi");
});

test("tanpa key, email hanya ditulis di terminal saat pengembangan", () => {
  expect(createMailer(env())).toBeUndefined();
  expect(createMailer(env(), { development: true })).toMatchObject({ delivers: false });
  expect(() => env({ RESEND_API_KEY: "re_uji" })).toThrow("EMAIL_FROM");
});
