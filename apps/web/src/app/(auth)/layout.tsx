import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { getWorkspace } from "@/lib/session";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  if (await getWorkspace()) redirect("/projects");
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-[440px] rounded-panel bg-surface px-6 py-9 sm:px-10">
        <Logo />
        {children}
      </div>
    </main>
  );
}
