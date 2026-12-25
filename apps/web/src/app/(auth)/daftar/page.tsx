import type { Metadata } from "next";
import { AuthForm, Switch } from "../auth-form";

export const metadata: Metadata = { title: "Buat akun" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="text-center font-display text-[32px] leading-tight font-bold tracking-[-0.02em]">Buat akun</h1>
      <p className="mt-1.5 text-center text-soft short:max-lg:hidden">Kamu langsung mendapat workspace sendiri.</p>
      <AuthForm mode="daftar" />
      <Switch question="Sudah punya akun?" href="/masuk" label="Masuk ke akunmu" />
    </>
  );
}
