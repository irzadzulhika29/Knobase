import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Buat akun" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="mt-8 text-2xl font-semibold">Buat akun</h1>
      <p className="mt-1.5 text-sm text-muted">Kamu langsung mendapat workspace sendiri untuk semua chatbotmu.</p>
      <AuthForm mode="daftar" />
      <p className="mt-6 text-sm text-muted">
        Sudah punya akun?{" "}
        <Link href="/masuk" className="font-medium text-accent-deep underline underline-offset-2">
          Masuk
        </Link>
      </p>
    </>
  );
}
