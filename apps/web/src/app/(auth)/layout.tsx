import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { getWorkspace } from "@/lib/session";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  if (await getWorkspace()) redirect("/ringkasan");
  return (
    <main className="app-backdrop grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-[440px] rounded-card bg-surface px-6 py-9 shadow-card sm:px-10">
        <Link href="/" className="inline-block rounded-xl">
          <Logo />
        </Link>
        {children}
      </div>
    </main>
  );
}
