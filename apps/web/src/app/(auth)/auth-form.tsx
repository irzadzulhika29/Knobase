"use client";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/button";
import { TextField } from "@/components/field";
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
    <form onSubmit={submit} className="mt-7 space-y-5">
      {isNew && <TextField label="Nama" name="name" required maxLength={80} autoComplete="name" />}
      <TextField label="Email" name="email" type="email" required autoComplete="email" />
      <TextField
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
      <Button type="submit" size="lg" pending={pending} className="w-full">
        {isNew ? "Buat akun" : "Masuk"}
      </Button>
    </form>
  );
}
