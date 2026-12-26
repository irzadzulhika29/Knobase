import { listProjects } from "@knobase/core/projects";
import { getUsage } from "@knobase/core/quota";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { Sidebar } from "@/components/sidebar";
import { TopBar } from "@/components/topbar";
import { services } from "@/lib/server";
import { requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { robots: { index: false } };

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { db, env } = services();
  const { workspaceId, userName, email } = await requireWorkspace();
  const [projects, usage] = await Promise.all([
    listProjects(db, workspaceId),
    getUsage(db, workspaceId, { limit: env.MONTHLY_CREDITS }),
  ]);
  const sidebar = <Sidebar projects={projects.map(({ id, name }) => ({ id, name }))} usage={usage} />;

  return (
    <div className="app-shell min-h-dvh p-3 sm:p-4 lg:p-6">
      <div aria-hidden="true" className="app-cover" />
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2"
      >
        Lewati menu
      </a>
      <div className="mx-auto flex max-w-[1560px] items-start gap-6">
        <aside className="sticky top-6 z-30 hidden h-[calc(100dvh-3rem)] w-[264px] shrink-0 flex-col overflow-y-auto overscroll-contain rounded-card bg-surface shadow-card lg:flex">
          <div className="flex h-[84px] shrink-0 items-center px-5">
            <Link href="/ringkasan" className="rounded-xl">
              <Logo />
            </Link>
          </div>
          {sidebar}
        </aside>
        <div className="app-column flex min-w-0 grow flex-col gap-6">
          <TopBar name={userName} email={email} sidebar={sidebar} />
          <main id="konten" tabIndex={-1} className="flex min-w-0 flex-col gap-6 outline-none">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
