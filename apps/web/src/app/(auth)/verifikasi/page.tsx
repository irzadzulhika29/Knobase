import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { requireGuest } from "@/lib/session";
import { Heading, RequestLinkForm } from "../auth-form";

export const metadata: Metadata = { title: "Verifikasi email", robots: { index: false } };

/** Tujuan tautan verifikasi. Bila berhasil, pengguna sudah masuk dan langsung ke Ringkasan. */
export default async function VerifyPage({ searchParams }: PageProps<"/verifikasi">) {
  const { error } = await searchParams;
  if (error === "INVALID_USER") {
    return (
      <>
        <Heading title="Kamu memakai akun lain">Keluar dulu dari akun yang sekarang, lalu buka lagi tautan di emailmu.</Heading>
        <ButtonLink href="/ringkasan" size="lg" className="mt-7 w-full">
          Buka dashboard
        </ButtonLink>
      </>
    );
  }
  await requireGuest();
  if (!error) redirect("/masuk");
  return <RequestLinkForm kind="verifikasi" />;
}
