"use client";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useSignOut } from "@/lib/auth-client";
import {
  ChartNoAxesColumn,
  ChevronsUpDown,
  CircleHelp,
  Code,
  Folder,
  FolderOpen,
  type IconType,
  IdCard,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Settings,
} from "./icons";
import { Menu, MenuLink } from "./menu";
import { PendingLabel } from "./pending-label";
import { Bone, Bones } from "./skeleton";

type Item = [path: string, label: string, icon: IconType];

const WORKSPACE_MENU: Item[] = [
  ["/ringkasan", "Ringkasan", LayoutDashboard],
  ["/projects", "Semua project", Folder],
  ["/pemakaian", "Pemakaian", ChartNoAxesColumn],
];
const PROJECT_MENU: Item[] = [
  ["file", "File", FolderOpen],
  ["persona", "Persona", IdCard],
  ["playground", "Playground", MessageSquareText],
  ["percakapan", "Percakapan", Inbox],
  ["pemasangan", "API & Pemasangan", Code],
];
const ACCOUNT_MENU: Item[] = [
  ["/pengaturan", "Pengaturan", Settings],
  ["/bantuan", "Bantuan", CircleHelp],
];

const itemClass =
  "flex h-11 w-full items-center gap-3 rounded-xl px-3.5 text-[15px] text-soft transition-colors hover:bg-wash hover:text-ink aria-[current]:bg-accent aria-[current]:font-semibold aria-[current]:text-on-accent aria-[current]:shadow-glow [&>svg]:text-accent-deep aria-[current]:[&>svg]:text-inherit";

const NavItem = ({ href, label, icon: Icon, active }: { href: string; label: string; icon: IconType; active: boolean }) => (
  <li>
    <Link href={href} aria-current={active ? "page" : undefined} className={itemClass}>
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <PendingLabel>{label}</PendingLabel>
    </Link>
  </li>
);

export function SidebarNav({ projects }: { projects: { id: string; name: string }[] }) {
  const pathname = usePathname();
  const { projectId } = useParams<{ projectId?: string }>();
  const current = projects.find((p) => p.id === projectId);

  return (
    <>
      <nav aria-label="Menu workspace">
        <ul className="space-y-1">
          {WORKSPACE_MENU.map(([href, label, icon]) => (
            <NavItem key={href} href={href} label={label} icon={icon} active={pathname === href} />
          ))}
        </ul>
      </nav>
      {current && (
        <div className="mt-4 border-t border-line pt-4">
          <Menu
            label={`Ganti project. Sekarang: ${current.name}`}
            align="start"
            className="mb-1 flex h-11 w-full items-center gap-2 rounded-xl px-3.5 text-left transition-colors hover:bg-wash"
            trigger={
              <>
                <span className="min-w-0 flex-1 truncate font-display font-bold">{current.name}</span>
                <ChevronsUpDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
              </>
            }
          >
            {projects.map((project) => (
              <MenuLink key={project.id} href={`/projects/${project.id}/file`} current={project.id === current.id}>
                {project.name}
              </MenuLink>
            ))}
          </Menu>
          <nav aria-label="Menu project">
            <ul className="space-y-1">
              {PROJECT_MENU.map(([segment, label, icon]) => {
                const href = `/projects/${current.id}/${segment}`;
                return <NavItem key={segment} href={href} label={label} icon={icon} active={pathname.startsWith(href)} />;
              })}
            </ul>
          </nav>
        </div>
      )}
    </>
  );
}

const ItemBones = ({ count }: { count: number }) =>
  Array.from({ length: count }, (_, index) => (
    <div key={index} className="flex h-11 items-center gap-3 px-3.5">
      <Bone className="size-5" />
      <Bone className={`h-4 ${index % 2 ? "w-28" : "w-20"}`} />
    </div>
  ));

export function SidebarBones() {
  const inProject = Boolean(useParams<{ projectId?: string }>().projectId);
  return (
    <Bones className="flex grow flex-col px-4 pb-4">
      <div className="space-y-1">
        <ItemBones count={WORKSPACE_MENU.length} />
      </div>
      {inProject && (
        <div className="mt-4 space-y-1 border-t border-line pt-4">
          <ItemBones count={PROJECT_MENU.length + 1} />
        </div>
      )}
      <Bone className="mx-3.5 mt-auto mb-2.5 h-8" />
    </Bones>
  );
}

export function AccountNav() {
  const pathname = usePathname();
  const signOut = useSignOut();
  return (
    <nav aria-label="Menu akun">
      <ul className="space-y-1">
        {ACCOUNT_MENU.map(([href, label, icon]) => (
          <NavItem key={href} href={href} label={label} icon={icon} active={pathname === href} />
        ))}
        <li>
          <button type="button" onClick={signOut} className={itemClass}>
            <LogOut className="size-5 shrink-0" aria-hidden="true" />
            Keluar
          </button>
        </li>
      </ul>
    </nav>
  );
}
