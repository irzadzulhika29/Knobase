import { hasSessionCookie } from "@knobase/core/auth";
import { listProjects } from "@knobase/core/projects";
import { getUsage } from "@knobase/core/quota";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cache, type ReactNode, Suspense } from "react";
import { Logo } from "@/components/logo";
import { Sidebar } from "@/components/sidebar";
import { SidebarBones } from "@/components/sidebar-nav";
import { TopBar, TopBarBones } from "@/components/topbar";
import { services } from "@/lib/server";
import { requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { robots: { index: false } };

const loadSidebar = cache(async () => {
  const { db, env } = services();
  const { workspaceId } = await requireWorkspace();
  const [projects, usage] = await Promise.all([
    listProjects(db, workspaceId),
    getUsage(db, workspaceId, { limit: env.MONTHLY_CREDITS }),
  ]);
  return { projects: projects.map(({ id, name }) => ({ id, name })), usage };
});

const AppSidebar = async () => <Sidebar {...await loadSidebar()} />;

async function AppTopBar() {
  const [{ userName, email }, data] = await Promise.all([requireWorkspace(), loadSidebar()]);
  return <TopBar name={userName} email={email} sidebar={<Sidebar {...data} />} />;
}

export default async function AppLayout({ children }: { children: ReactNode }) {
  // Hanya membaca cookie, jadi yang belum masuk dialihkan sebelum kerangka tampil. Sesinya diperiksa di setiap bagian yang membaca data.
  if (!hasSessionCookie(await headers())) redirect("/masuk");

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
          <Suspense fallback={<SidebarBones />}>
            <AppSidebar />
          </Suspense>
        </aside>
        <div className="app-column flex min-w-0 grow flex-col gap-6">
          <Suspense fallback={<TopBarBones />}>
            <AppTopBar />
          </Suspense>
          <main id="konten" tabIndex={-1} className="flex min-w-0 flex-col gap-6 outline-none">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
