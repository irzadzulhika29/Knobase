"use client";
import { Lock, type LucideIcon, Mail, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ComponentProps, type FormEvent, useId, useState } from "react";
import { Button, ButtonLink } from "@/components/button";
import { Notice } from "@/components/notice";
import { authClient, authMessage } from "@/lib/auth-client";

export function AuthForm({ mode }: { mode: "masuk" | "daftar" }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const isNew = mode === "daftar";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setPending(true);
    setError(undefined);
    const { error } = isNew
      ? await authClient.signUp.email({ email, password, name: String(form.get("name")).trim() })
      : await authClient.signIn.email({ email, password });
    if (error) {
      setError(authMessage(error));
      return setPending(false);
    }
    router.replace("/ringkasan");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-7 space-y-4 short:mt-5 short:space-y-3">
      {isNew && <IconField icon={UserRound} label="Nama" name="name" required maxLength={80} autoComplete="name" />}
      <IconField icon={Mail} label="Email" name="email" type="email" required autoComplete="email" />
      <IconField
        icon={Lock}
        label="Kata sandi"
        name="password"
        type="password"
        required
        minLength={isNew ? 10 : undefined}
        maxLength={128}
        autoComplete={isNew ? "new-password" : "current-password"}
        hint={isNew ? "Minimal 10 karakter." : undefined}
      />
      {error && <Notice kind="error">{error}</Notice>}
      <div className="pt-2 text-center short:pt-1">
        <Button type="submit" size="lg" pending={pending} className="min-w-36 bg-linear-to-r from-[#9cf3a8] to-accent shadow-glow">
          {isNew ? "Buat akun" : "Masuk"}
        </Button>
      </div>
    </form>
  );
}

type IconFieldProps = { icon: LucideIcon; label: string; hint?: string } & ComponentProps<"input">;

/** Label mengisi kotak yang kosong, lalu naik ke atas isinya. */
function IconField({ icon: Icon, label, hint, ...rest }: IconFieldProps) {
  const id = useId();
  return (
    <div>
      <div className="relative">
        <Icon className="pointer-events-none absolute top-1/2 left-4.5 size-5 -translate-y-1/2" strokeWidth={2} aria-hidden="true" />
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
export const Switch = ({ question, href, label }: { question: string; href: string; label: string }) => (
  <>
    <p className="mt-9 mb-5 short:mt-5 short:mb-3 flex items-center gap-3 text-[15px] text-soft before:h-px before:grow before:bg-line after:h-px after:grow after:bg-line">{question}</p>
    <ButtonLink href={href} variant="secondary" size="lg" className="w-full">
      {label}
    </ButtonLink>
  </>
);
