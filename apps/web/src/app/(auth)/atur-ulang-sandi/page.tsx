import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { Heading, ResetPasswordForm } from "../auth-form";

/** Alamat halaman ini memuat token, jadi tidak boleh ikut terkirim ke halaman lain. */
export const metadata: Metadata = { title: "Buat kata sandi baru", referrer: "no-referrer", robots: { index: false } };

/** Tetap terbuka bagi yang sudah masuk, karena bisa saja ia lupa kata sandinya di perangkat ini juga. */
export default async function ResetPasswordPage({ searchParams }: PageProps<"/atur-ulang-sandi">) {
  const { token } = await searchParams;
  if (typeof token === "string" && token) return <ResetPasswordForm token={token} />;
  return (
    <>
      <Heading title="Tautan tidak berlaku">Tautannya sudah dipakai atau lewat dari 1 jam.</Heading>
      <ButtonLink href="/lupa-sandi" size="lg" className="mt-7 w-full">
        Minta tautan baru
      </ButtonLink>
    </>
  );
}
