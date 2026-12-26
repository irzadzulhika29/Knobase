import type { Metadata } from "next";
import { requireGuest } from "@/lib/session";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = {
  title: "Buat akun",
  description: "Buat akun Knobase gratis, unggah file bisnismu, dan pasang chatbot AI di website. Tanpa kartu kredit.",
  alternates: { canonical: "/daftar" },
};

export default async function SignUpPage() {
  await requireGuest();
  return <AuthForm mode="daftar" />;
}
