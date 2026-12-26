import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getSessionCookie } from "better-auth/cookies";
import { asc, eq, sql } from "drizzle-orm";
import type { Db, Tx } from "./db/client.ts";
import * as schema from "./db/schema/index.ts";
import type { Mail, Mailer } from "./email.ts";
import { UserError } from "./errors.ts";
import { hitRateLimit } from "./rate-limit.ts";

async function findWorkspace(db: Db | Tx, userId: string): Promise<string | undefined> {
  const [row] = await db
    .select({ id: schema.member.organizationId })
    .from(schema.member)
    .where(eq(schema.member.userId, userId))
    .orderBy(asc(schema.member.createdAt))
    .limit(1);
  return row?.id;
}

/**
 * Workspace pertama milik pengguna, dibuat bila belum ada. Keanggotaannya dibaca di setiap permintaan, bukan disimpan
 * di sesi, supaya akses yang dicabut langsung berakhir.
 */
export async function ensureWorkspace(db: Db, userId: string): Promise<string> {
  const found = await findWorkspace(db, userId);
  if (found) return found;
  return db.transaction(async (tx) => {
    // Dua permintaan bersamaan tidak boleh membuat dua workspace.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}))`);
    const existing = await findWorkspace(tx, userId);
    if (existing) return existing;

    const [user] = await tx.select({ name: schema.user.name }).from(schema.user).where(eq(schema.user.id, userId));
    const id = randomUUID();
    const createdAt = new Date();
    await tx.insert(schema.organization).values({ id, slug: id, name: `Workspace ${user?.name ?? ""}`.trim(), createdAt });
    await tx.insert(schema.member).values({ id: randomUUID(), organizationId: id, userId, role: "owner", createdAt });
    return id;
  });
}

/** Hanya melihat ada tidaknya cookie, tanpa database. Bukan bukti bahwa sesinya masih berlaku. */
export const hasSessionCookie = (headers: Headers): boolean => getSessionCookie(headers) !== null;

export async function getWorkspaceName(db: Db, workspaceId: string): Promise<string> {
  const [row] = await db.select({ name: schema.organization.name }).from(schema.organization).where(eq(schema.organization.id, workspaceId));
  return row?.name ?? "";
}

export async function renameWorkspace(db: Db, workspaceId: string, name: string): Promise<void> {
  const value = name.trim();
  if (!value || value.length > 80) throw new UserError("invalid_name", "Nama workspace harus 1 sampai 80 karakter.");
  await db.update(schema.organization).set({ name: value }).where(eq(schema.organization.id, workspaceId));
}

const LINK_LIFETIME = 3600;
const EMAILS_PER_HOUR = 5;

/** Halaman tujuan setelah tautan di email dibuka. Diisi di sini, bukan diterima dari browser. */
const VERIFIED_PAGE = "/verifikasi";
const RESET_PAGE = "/atur-ulang-sandi";

type AuthOptions = {
  secret: string;
  baseURL: string;
  mailer?: Mailer;
  /** Menjaga fungsi tetap hidup sampai email terkirim, sementara balasannya sudah dikirim ke browser. */
  background?: (task: Promise<unknown>) => void;
  /** Bawaannya hanya menyala di production. */
  rateLimit?: boolean;
};

export function createAuth(db: Db, { secret, baseURL, mailer, background, rateLimit }: AuthOptions) {
  const site = baseURL.replace(/\/+$/, "");
  const link = (path: string, to: string) => `${site}/api/auth/${path}callbackURL=${encodeURIComponent(to)}`;

  /** Galat hanya dicatat. Kalau diteruskan, balasannya membocorkan email mana yang terdaftar. */
  async function deliver(user: { id: string; email: string }, mail: Mail) {
    try {
      const { ok } = await hitRateLimit(db, `email:${user.id}`, { limit: EMAILS_PER_HOUR, windowSec: 3600 });
      if (ok) await mailer!.send(user.email, mail);
      else console.warn("[email] Dilewati: akun ini sudah mencapai batas email per jam.");
    } catch (error) {
      console.error("[email]", error);
    }
  }

  return betterAuth({
    secret,
    baseURL,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      requireEmailVerification: mailer?.delivers ?? false,
      resetPasswordTokenExpiresIn: LINK_LIFETIME,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword:
        mailer &&
        (({ user, token }) =>
          deliver(user, {
            subject: "Atur ulang kata sandi Knobase",
            text: "Klik tombol ini untuk membuat kata sandi baru.",
            button: "Buat kata sandi baru",
            url: link(`reset-password/${token}?`, RESET_PAGE),
            note: "Tautan ini berlaku 1 jam. Kalau kamu tidak memintanya, abaikan email ini. Kata sandimu tidak berubah.",
          })),
      // Yang bisa membuka tautan di email itu sudah pasti pemilik emailnya.
      onPasswordReset: async ({ user }) => {
        await db.update(schema.user).set({ emailVerified: true }).where(eq(schema.user.id, user.id));
      },
      onExistingUserSignUp: ({ user }) =>
        deliver(user, {
          subject: "Kamu sudah punya akun Knobase",
          text: "Ada yang mendaftar dengan email ini, padahal akunnya sudah ada. Kalau itu kamu, masuk saja dengan kata sandimu.",
          button: "Masuk",
          url: `${site}/masuk`,
          note: "Lupa kata sandinya? Pilih Lupa kata sandi di halaman masuk. Kalau bukan kamu yang mendaftar, abaikan email ini.",
        }),
    },
    emailVerification: {
      sendOnSignUp: mailer?.delivers ?? false,
      sendOnSignIn: mailer?.delivers ?? false,
      autoSignInAfterVerification: true,
      expiresIn: LINK_LIFETIME,
      sendVerificationEmail:
        mailer &&
        (({ user, token }) =>
          deliver(user, {
            subject: "Verifikasi emailmu di Knobase",
            text: "Klik tombol ini untuk mengaktifkan akun Knobase-mu.",
            button: "Verifikasi email",
            url: link(`verify-email?token=${token}&`, VERIFIED_PAGE),
            note: "Tautan ini berlaku 1 jam. Kalau kamu tidak mendaftar di Knobase, abaikan email ini.",
          })),
    },
    advanced: { backgroundTasks: background && { handler: background } },
    // Bawaannya menghitung di memori, padahal di Vercel tiap salinan server punya memorinya sendiri.
    rateLimit: {
      enabled: rateLimit,
      customStorage: {
        async consume(key, { window, max }) {
          const { ok, retryAfter } = await hitRateLimit(db, `auth:${key}`, { limit: max, windowSec: window });
          return { allowed: ok, retryAfter: ok ? null : retryAfter };
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
