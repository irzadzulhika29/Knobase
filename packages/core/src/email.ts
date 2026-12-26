import type { Env } from "./env.ts";

export type Mail = { subject: string; text: string; button: string; url: string; note: string };

export interface Mailer {
  /** Benar bila emailnya sungguh sampai ke penerima, sehingga verifikasi boleh diwajibkan. */
  delivers: boolean;
  send(to: string, mail: Mail): Promise<void>;
}

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Isinya tidak pernah memuat tulisan dari pendaftar, supaya formulir daftar tidak bisa dipakai mengirim pesan ke orang lain. */
const html = ({ subject, text, button, url, note }: Mail) => `<!doctype html>
<html lang="id">
<body style="margin:0;padding:32px 16px;background:#edefed;font-family:Arial,sans-serif;color:#00261d">
<div style="max-width:440px;margin:0 auto;padding:32px;background:#ffffff;border-radius:20px">
<p style="margin:0 0 24px;font-size:18px;font-weight:bold">Knobase</p>
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.3">${escape(subject)}</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.5">${escape(text)}</p>
<a href="${escape(url)}" style="display:inline-block;padding:13px 22px;background:#56e16c;border-radius:12px;color:#00261d;font-size:15px;font-weight:bold;text-decoration:none">${escape(button)}</a>
<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#586860">${escape(note)}</p>
</div>
</body>
</html>`;

const plain = ({ text, url, note }: Mail) => `${text}\n\n${url}\n\n${note}`;

function createResend({ apiKey, from, baseUrl }: { apiKey: string; from: string; baseUrl: string }): Mailer {
  return {
    delivers: true,
    async send(to, mail) {
      const response = await fetch(`${baseUrl.replace(/\/+$/, "")}/emails`, {
        method: "POST",
        headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({ from, to, subject: mail.subject, text: plain(mail), html: html(mail) }),
        signal: AbortSignal.timeout(15_000),
      });
      if (response.ok) return;
      const { message } = (await response.json().catch(() => ({}))) as { message?: string };
      throw new Error(`Resend menolak email (${response.status}): ${message ?? "tanpa keterangan"}`);
    },
  };
}

/** Untuk `npm run dev` tanpa key: isi email ditulis di terminal, jadi alurnya tetap bisa dicoba. */
const terminal: Mailer = {
  delivers: false,
  async send(_to, mail) {
    console.info(`[email] ${mail.subject}\n${mail.url}`);
  },
};

/** Kosong bila email belum disiapkan. Di server sungguhan, tautannya tidak boleh ikut tercatat di log. */
export function createMailer(env: Env, { development = false } = {}): Mailer | undefined {
  if (env.RESEND_API_KEY && env.EMAIL_FROM) {
    return createResend({ apiKey: env.RESEND_API_KEY, from: env.EMAIL_FROM, baseUrl: env.RESEND_BASE_URL });
  }
  return development ? terminal : undefined;
}
