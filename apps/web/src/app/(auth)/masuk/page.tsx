import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <>
      <h1 className="mt-8 font-display text-[28px] font-bold tracking-[-0.02em]">Masuk ke workspace</h1>
      <AuthForm mode="masuk" />
      <p className="mt-6 text-sm text-muted">
        Belum punya akun?{" "}
        <Link href="/daftar" className="font-medium text-accent-deep underline underline-offset-2">
          Buat akun
        </Link>
      </p>
    </>
  );
}
