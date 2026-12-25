import type { Metadata } from "next";
import { AuthForm, Switch } from "../auth-form";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-center font-display text-[32px] leading-tight font-bold tracking-[-0.02em]">Masuk</h1>
      <p className="mt-1.5 text-center text-soft">Lanjut ke workspace dan chatbotmu.</p>
      <AuthForm mode="masuk" />
      <Switch question="Belum punya akun?" href="/daftar" label="Buat akun baru" />
    </>
  );
}
