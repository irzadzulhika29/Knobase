"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ComponentProps, type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/button";
import { type IconType, Lock, Mail, UserRound } from "@/components/icons";
import { Notice } from "@/components/notice";
import { authClient, authMessage } from "@/lib/auth-client";

const FORM = "mt-7 space-y-4 short:mt-5 short:space-y-3";

/** `focus`: judul menggantikan formulir yang baru dikirim, jadi pembaca layar perlu diberi tahu. */
export function Heading({ title, children, focus = false, className = "" }: { title: string; children: ReactNode; focus?: boolean; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focus) ref.current?.focus();
  }, [focus]);
  return (
    <>
      <h1 ref={ref} tabIndex={focus ? -1 : undefined} className="text-center font-display text-[32px] leading-tight font-bold tracking-[-0.02em] outline-none">
        {title}
      </h1>
      <p className={`mt-1.5 text-center wrap-anywhere text-soft ${className}`}>{children}</p>
    </>
  );
}

export function AuthForm({ mode, canResetPassword = false }: { mode: "masuk" | "daftar"; canResetPassword?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [unverified, setUnverified] = useState<string>();
  const isNew = mode === "daftar";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setPending(true);
    setError(undefined);
    const { data, error } = isNew
      ? await authClient.signUp.email({ email, password, name: String(form.get("name")).trim() })
      : await authClient.signIn.email({ email, password });
    // Tanpa token berarti akunnya dibuat, tetapi emailnya harus diverifikasi dulu.
    if (error?.code === "EMAIL_NOT_VERIFIED" || (data && !data.token)) {
      setUnverified(email);
      return setPending(false);
    }
    if (error) {
      setError(authMessage(error));
      return setPending(false);
    }
    router.replace("/ringkasan");
    router.refresh();
  }

  if (unverified) return <CheckEmail email={unverified} onBack={() => setUnverified(undefined)} />;

  return (
    <>
      <Heading title={isNew ? "Buat akun" : "Masuk"} className={isNew ? "short:max-lg:hidden" : ""}>
        {isNew ? "Kamu langsung mendapat workspace sendiri." : "Lanjut ke workspace dan chatbotmu."}
      </Heading>
      <form onSubmit={submit} className={FORM}>
        {isNew && <IconField icon={UserRound} label="Nama" name="name" required maxLength={80} autoComplete="name" />}
        <EmailField />
        {isNew ? <NewPasswordField label="Kata sandi" /> : <IconField icon={Lock} label="Kata sandi" name="password" type="password" required maxLength={128} autoComplete="current-password" />}
        {canResetPassword && (
          <Link href="/lupa-sandi" className="ml-auto block w-fit rounded-lg py-1 text-sm font-semibold text-accent-deep underline-offset-4 hover:underline">
            Lupa kata sandi?
          </Link>
        )}
        {error && <Notice kind="error">{error}</Notice>}
        <Button type="submit" size="lg" pending={pending} className="w-full">
          {isNew ? "Buat akun" : "Masuk"}
        </Button>
      </form>
      {isNew ? <Switch question="Sudah punya akun?" href="/masuk" label="Masuk ke akunmu" /> : <Switch question="Belum punya akun?" href="/daftar" label="Buat akun baru" />}
    </>
  );
}

function CheckEmail({ email, onBack }: { email: string; onBack: () => void }) {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<{ kind: "success" | "error"; text: string }>();

  async function resend() {
    setPending(true);
    const { error } = await authClient.sendVerificationEmail({ email });
    setPending(false);
    setStatus(error ? { kind: "error", text: authMessage(error) } : { kind: "success", text: "Tautan baru sudah dikirim." });
  }

  return (
    <>
      <Heading title="Cek emailmu" focus>
        Kami mengirim tautan verifikasi ke <strong className="font-semibold text-ink">{email}</strong>. Buka tautannya untuk masuk.
      </Heading>
      <p className="mt-4 text-center text-sm text-muted">Belum ada? Periksa juga folder spam.</p>
      <div className={FORM}>
        {status && <Notice kind={status.kind}>{status.text}</Notice>}
        <Button size="lg" variant="secondary" pending={pending} onClick={resend} className="w-full">
          Kirim ulang
        </Button>
        <Button size="lg" variant="ghost" onClick={onBack} className="w-full">
          Pakai email lain
        </Button>
      </div>
    </>
  );
}

/** Satu kolom email yang meminta tautan baru: untuk lupa kata sandi, dan untuk verifikasi yang kedaluwarsa. */
export function RequestLinkForm({ kind }: { kind: "sandi" | "verifikasi" }) {
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string>();
  const forgot = kind === "sandi";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));
    setPending(true);
    setError(undefined);
    const { error } = forgot ? await authClient.requestPasswordReset({ email }) : await authClient.sendVerificationEmail({ email });
    setPending(false);
    if (error) return setError(authMessage(error));
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <>
        <Heading title="Cek emailmu" focus>
          Kalau <strong className="font-semibold text-ink">{sentTo}</strong> {forgot ? "terdaftar" : "menunggu verifikasi"}, tautannya sudah dikirim dan berlaku 1 jam.
        </Heading>
        <p className="mt-4 text-center text-sm text-muted">Belum ada? Periksa juga folder spam.</p>
        <ButtonLink href="/masuk" variant="secondary" size="lg" className="mt-7 w-full">
          Kembali ke halaman masuk
        </ButtonLink>
      </>
    );
  }

  return (
    <>
      <Heading title={forgot ? "Lupa kata sandi" : "Tautan tidak berlaku"}>
        {forgot ? "Kami kirim tautan untuk membuat kata sandi baru." : "Tautan verifikasinya salah atau kedaluwarsa. Minta yang baru."}
      </Heading>
      <form onSubmit={submit} className={FORM}>
        <EmailField />
        {error && <Notice kind="error">{error}</Notice>}
        <Button type="submit" size="lg" pending={pending} className="w-full">
          Kirim tautan
        </Button>
        <ButtonLink href="/masuk" variant="ghost" size="lg" className="w-full">
          Kembali ke halaman masuk
        </ButtonLink>
      </form>
    </>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [error, setError] = useState<{ code?: string; text: string }>();
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newPassword = String(new FormData(event.currentTarget).get("password"));
    setPending(true);
    setError(undefined);
    const { error } = await authClient.resetPassword({ newPassword, token });
    setPending(false);
    if (error) return setError({ code: error.code, text: authMessage(error) });
    setDone(true);
  }

  if (done) {
    return (
      <>
        <Heading title="Kata sandi diganti" focus>
          Semua perangkat sudah dikeluarkan. Masuk lagi dengan kata sandi barumu.
        </Heading>
        <ButtonLink href="/masuk" size="lg" className="mt-7 w-full">
          Masuk
        </ButtonLink>
      </>
    );
  }

  return (
    <>
      <Heading title="Buat kata sandi baru">Setelah ini kamu perlu masuk lagi di semua perangkat.</Heading>
      <form onSubmit={submit} className={FORM}>
        <NewPasswordField label="Kata sandi baru" />
        {error && <Notice kind="error">{error.text}</Notice>}
        {error?.code === "INVALID_TOKEN" ? (
          <ButtonLink href="/lupa-sandi" size="lg" className="w-full">
            Minta tautan baru
          </ButtonLink>
        ) : (
          <Button type="submit" size="lg" pending={pending} className="w-full">
            Simpan kata sandi
          </Button>
        )}
      </form>
    </>
  );
}

const EmailField = () => <IconField icon={Mail} label="Email" name="email" type="email" required autoComplete="email" />;

const NewPasswordField = ({ label }: { label: string }) => (
  <IconField icon={Lock} label={label} name="password" type="password" required minLength={10} maxLength={128} autoComplete="new-password" hint="Minimal 10 karakter." />
);

type IconFieldProps = { icon: IconType; label: string; hint?: string } & ComponentProps<"input">;

/** Label mengisi kotak yang kosong, lalu naik ke atas isinya. */
function IconField({ icon: Icon, label, hint, ...rest }: IconFieldProps) {
  const id = useId();
  return (
    <div>
      <div className="relative">
        <Icon className="pointer-events-none absolute top-1/2 left-4.5 size-5 -translate-y-1/2" aria-hidden="true" />
        <input
          {...rest}
          id={id}
          placeholder=" "
          aria-describedby={hint ? `${id}-note` : undefined}
          className="peer h-14 w-full short:h-13 rounded-2xl bg-[#eefaf0] pt-5 pr-4 pb-1 pl-13 ring-1 ring-rule transition-shadow ring-inset autofill:shadow-[inset_0_0_0_60px_#eefaf0] focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-accent-deep"
        />
        <label htmlFor={id} className="pointer-events-none absolute top-2 left-13 text-xs font-medium text-soft transition-all duration-150 peer-not-focus:peer-placeholder-shown:peer-not-autofill:top-4 peer-not-focus:peer-placeholder-shown:peer-not-autofill:text-[15px]">
          {label}
        </label>
      </div>
      {hint && (
        <p id={`${id}-note`} className="mt-1.5 pl-1 text-[13px] text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

/** Garis dengan tulisan di tengah, lalu jalan ke halaman satunya. */
const Switch = ({ question, href, label }: { question: string; href: string; label: string }) => (
  <>
    <p className="mt-9 mb-5 short:mt-5 short:mb-3 flex items-center gap-3 text-[15px] text-soft before:h-px before:grow before:bg-line after:h-px after:grow after:bg-line">{question}</p>
    <ButtonLink href={href} variant="secondary" size="lg" className="w-full">
      {label}
    </ButtonLink>
  </>
);
