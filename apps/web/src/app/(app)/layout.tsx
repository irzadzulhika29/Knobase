import { listProjects } from "@knobase/core/projects";
import { getUsage } from "@knobase/core/quota";
import type { ReactNode } from "react";
import { Sidebar } from "@/components/sidebar";
import { TopBar } from "@/components/topbar";
import { services } from "@/lib/server";
import { requireWorkspace } from "@/lib/session";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { db, env } = services();
  const { workspaceId, userName, email } = await requireWorkspace();
  const [projects, usage] = await Promise.all([
    listProjects(db, workspaceId),
    getUsage(db, workspaceId, { limit: env.MONTHLY_CREDITS }),
  ]);
  const sidebar = <Sidebar projects={projects.map(({ id, name }) => ({ id, name }))} usage={usage} />;

  return (
    <div className="min-h-dvh lg:h-dvh lg:p-8">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2"
      >
        Lewati menu
      </a>
      <div className="mx-auto flex min-h-dvh max-w-[1440px] flex-col overflow-clip bg-surface lg:h-full lg:min-h-0 lg:rounded-panel">
        <TopBar name={userName} email={email} sidebar={sidebar} />
        <div className="flex min-h-0 grow">
          <aside className="hidden w-[271px] shrink-0 overflow-y-auto overscroll-contain bg-rail lg:block">{sidebar}</aside>
          <main id="konten" tabIndex={-1} className="flex min-w-0 grow flex-col bg-wash outline-none lg:overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
