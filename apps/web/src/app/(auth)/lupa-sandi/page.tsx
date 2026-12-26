import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { services } from "@/lib/server";
import { RequestLinkForm } from "../auth-form";

export const metadata: Metadata = { title: "Lupa kata sandi", robots: { index: false } };

export default async function ForgotPasswordPage() {
  // `next build` berjalan tanpa .env, jadi halaman ini tidak boleh dibuat saat itu.
  await connection();
  if (!services().canResetPassword) redirect("/masuk");
  return <RequestLinkForm kind="sandi" />;
}
