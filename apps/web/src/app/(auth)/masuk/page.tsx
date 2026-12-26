import type { Metadata } from "next";
import { services } from "@/lib/server";
import { requireGuest } from "@/lib/session";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke Knobase untuk mengatur chatbot dan membaca percakapan pelanggan.",
  alternates: { canonical: "/masuk" },
};

export default async function LoginPage() {
  await requireGuest();
  return <AuthForm mode="masuk" canResetPassword={services().canResetPassword} />;
}
