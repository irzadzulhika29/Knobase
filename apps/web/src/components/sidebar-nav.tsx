"use client";
import {
  ChevronsUpDown,
  Code,
  FolderOpen,
  Inbox,
  LayoutGrid,
  type LucideIcon,
  MessageSquareText,
  Share2,
  Smile,
} from "lucide-react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { Menu, MenuLink } from "./menu";

const PROJECT_MENU: [segment: string, label: string, icon: LucideIcon][] = [
  ["file", "File", FolderOpen],
  ["persona", "Persona", Smile],
  ["playground", "Playground", MessageSquareText],
  ["channel", "Channel", Share2],
  ["percakapan", "Percakapan", Inbox],
  ["pemasangan", "API & Pemasangan", Code],
];

function NavItem({ href, label, icon: Icon, active }: { href: string; label: string; icon: LucideIcon; active: boolean }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex h-[46px] items-center gap-6 rounded-lg px-3 text-[15px] transition-colors hover:text-ink aria-[current]:font-semibold aria-[current]:text-accent-deep ${active ? "" : "text-muted"}`}
      >
        <Icon className={`size-[21px] shrink-0 ${active ? "text-accent" : ""}`} strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
        {label}
      </Link>
    </li>
  );
}

export function SidebarNav({ projects }: { projects: { id: string; name: string }[] }) {
  const pathname = usePathname();
  const { projectId } = useParams<{ projectId?: string }>();
  const current = projects.find((p) => p.id === projectId);

  if (!current) {
    return (
      <nav aria-label="Menu workspace" className="px-6 pt-3">
        <ul>
          <NavItem href="/projects" label="Semua project" icon={LayoutGrid} active={pathname === "/projects"} />
        </ul>
      </nav>
    );
  }

  const base = `/projects/${current.id}`;
  return (
    <div className="px-6 pt-3">
      <Menu
        label={`Ganti project. Sekarang: ${current.name}`}
        align="start"
        className="flex h-[46px] w-full items-center gap-2 rounded-lg px-3 text-left transition-colors hover:bg-wash"
        trigger={
          <>
            <span className="min-w-0 flex-1 truncate font-semibold">{current.name}</span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
          </>
        }
      >
        {projects.map((project) => (
          <MenuLink key={project.id} href={`/projects/${project.id}/file`} current={project.id === current.id}>
            {project.name}
          </MenuLink>
        ))}
        <div className="my-1.5 border-t border-line" />
        <MenuLink href="/projects" icon={LayoutGrid}>
          Semua project
        </MenuLink>
      </Menu>
      <nav aria-label="Menu project" className="mt-2">
        <ul>
          {PROJECT_MENU.map(([segment, label, icon]) => {
            const href = `${base}/${segment}`;
            return <NavItem key={segment} href={href} label={label} icon={icon} active={pathname.startsWith(href)} />;
          })}
        </ul>
      </nav>
    </div>
  );
}
