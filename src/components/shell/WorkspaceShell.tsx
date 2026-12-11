"use client";

import { PushToggle } from "@/components/PushToggle";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { LangToggle, tr } from "@/lib/i18n";
import { ROLE_LABELS } from "@/features/hr/utils";
import { ChangePasswordModal } from "@/features/hr/components/ChangePasswordModal";
import { NavIcon } from "@/features/hr/NavIcon";
import { readStored, useStoredChoice, writeStored } from "@/lib/useStoredChoice";
import { ThemeToggle } from "@/components/ThemeToggle";

const COLLAPSE_KEY = "yorsys.hr.sidebarCollapsed";

export type ShellItem = { href: string; label: string; group: string; icon?: string; badge?: number };
export type ShellGroup = { id: string; label: string };

export type Workspace = { id: "executive" | "hr" | "finance" | "inventory" | "purchasing" | "outlets" | "admin" | "hod" | "frontoffice"; href: string; add_only?: boolean; stock_only?: boolean; pages?: { assets: boolean; costs: boolean; projects: boolean } };
export type WorkspacesInfo = { role: string; username: string; full_name: string; workspaces: Workspace[] };

export const useWorkspaces = () =>
  useQuery({ queryKey: ["workspaces"], queryFn: () => api.get<WorkspacesInfo>("/workspaces"), staleTime: 5 * 60_000 });

const WS_LABEL: Record<Workspace["id"], [string, string, string]> = {
  executive: ["Executive", "ຜູ້ບໍລິຫານ", "GM · COO · CEO sign-offs & overview"],
  admin: ["Admin", "ແອັດມິນ", "Logins, outlets & departments, approval settings"],
  hr: ["HR", "ບຸກຄະລາກອນ", "Human Resources"],
  finance: ["Finance", "ບັນຊີ", "Accounting"],
  inventory: ["Inventory", "ສາງ", "Stock & purchasing"],
  purchasing: ["Purchasing", "ຈັດຊື້", "Buying for the group"],
  outlets: ["Outlets", "ຈຸດຂາຍ", "Cashier & F&B management"],
  hod: ["HOD", "HOD", "My department approvals"],
  frontoffice: ["Hotel", "ໂຮງແຮມ", "Hotel — reservations, rooms & guests"],
};
export const workspaceName = (id: Workspace["id"]) => tr(WS_LABEL[id][0], WS_LABEL[id][1]);

/** True when the path is this screen or a page under it — "/hr/leave" must not match "/hr/leave-quota". */
/** Phone tab bar: these pages first (when the person has them), then the menu order — 4 tabs + "Menu". */
const TAB_PREF: Partial<Record<Workspace["id"], string[]>> = {
  hr: ["/hr/dashboard", "/hr/attendance", "/hr/leave", "/hr/approvals"],
  frontoffice: ["/front-office/dashboard", "/front-office/calendar", "/front-office/checkinout", "/front-office/folio", "/front-office/housekeeping", "/front-office/status"],
};
function pickTabs(ws: Workspace["id"], items: ShellItem[]) {
  const out: ShellItem[] = [];
  for (const h of TAB_PREF[ws] ?? []) {
    const it = items.find((i) => i.href === h);
    if (it && out.length < 4) out.push(it);
  }
  for (const it of items) if (out.length < 4 && !out.includes(it)) out.push(it);
  return out;
}

export const onPage = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + "/");

/**
 * The signed-in frame every workspace shares: a floating glass sidebar (brand +
 * workspace switcher, page search, grouped screens, signed-in user) that folds
 * to an icon rail, and a floating glass page header.
 */
export function WorkspaceShell({
  workspace,
  subtitle,
  groups,
  items,
  scope,
  bell,
  children,
}: {
  workspace: Workspace["id"];
  subtitle: string;
  groups: ShellGroup[];
  items: ShellItem[];
  /** shown in the header pill (text, or a picker such as the Front Office resort) */
  scope: ReactNode;
  bell?: { href: string; count: number; title: string };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const ws = useWorkspaces();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [find, setFind] = useState("");
  const collapsed = useStoredChoice(() => readStored(COLLAPSE_KEY) === "1", false);
  const findRef = useRef<HTMLInputElement>(null);
  const toggleCollapsed = (next = !collapsed) => writeStored(COLLAPSE_KEY, next ? "1" : "0");

  const current = items.find((n) => onPage(pathname, n.href));
  const currentGroup = groups.find((g) => g.id === current?.group);
  const others = (ws.data?.workspaces ?? []).filter((w) => w.id !== workspace);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    qc.clear();
    router.replace("/login");
  }

  const user = ws.data?.username ?? "";
  const role = ws.data?.role ?? "";
  const q = find.trim().toLowerCase();
  const shown = q ? items.filter((n) => n.label.toLowerCase().includes(q)) : items;

  return (
    <div className={`hr-app${collapsed ? " collapsed" : ""}`}>
      {menuOpen && <div className="side-scrim" onClick={() => setMenuOpen(false)} aria-hidden />}
      <aside className={`side-nav${menuOpen ? " open" : ""}`} aria-label={workspaceName(workspace)}>
        <div className="side-brand">
          <span className="side-mark">Y</span>
          <div className="side-brand-text">
            {others.length > 0 ? (
              <button type="button" className="side-title ws-switch" onClick={() => setSwitchOpen((o) => !o)} aria-expanded={switchOpen} title={tr("Switch workspace", "ປ່ຽນພື້ນທີ່ເຮັດວຽກ")}>
                Yorsys <span>{WS_LABEL[workspace][0]}</span> <i aria-hidden>▾</i>
              </button>
            ) : (
              <div className="side-title">
                Yorsys <span>{WS_LABEL[workspace][0]}</span>
              </div>
            )}
            <div className="side-sub">{subtitle}</div>
            {switchOpen && others.length > 0 && (
              <div className="ws-menu" role="menu">
                {others.map((w) => (
                  <Link key={w.id} href={w.href} role="menuitem" onClick={() => setSwitchOpen(false)}>
                    <b>Yorsys {WS_LABEL[w.id][0]}</b>
                    <span>{tr(WS_LABEL[w.id][2], WS_LABEL[w.id][1])}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            className="side-collapse"
            onClick={() => toggleCollapsed()}
            title={collapsed ? tr("Show the menu", "ເປີດເມນູ") : tr("Fold to icons", "ພັບເປັນໄອຄອນ")}
            aria-label={collapsed ? tr("Show the menu", "ເປີດເມນູ") : tr("Fold to icons", "ພັບເປັນໄອຄອນ")}
            aria-expanded={!collapsed}
          >
            <NavIcon name={collapsed ? "expand" : "collapse"} size={18} />
          </button>
        </div>
        <div className="side-search">
          <button
            type="button"
            className="side-search-icon"
            tabIndex={collapsed ? 0 : -1}
            aria-label={tr("Find a page", "ຊອກຫາໜ້າ")}
            onClick={() => {
              if (collapsed) toggleCollapsed(false);
              setTimeout(() => findRef.current?.focus(), 60);
            }}
          >
            <NavIcon name="search" size={17} />
          </button>
          <input ref={findRef} value={find} onChange={(e) => setFind(e.target.value)} placeholder={tr("Find a page…", "ຊອກຫາໜ້າ…")} aria-label={tr("Find a page", "ຊອກຫາໜ້າ")} />
        </div>
        <nav className="side-groups">
          {groups.map((g) => {
            const list = shown.filter((n) => n.group === g.id);
            if (list.length === 0) return null;
            return (
              <div className="side-group" key={g.id}>
                <div className="side-group-label">{g.label}</div>
                {list.map((n) => (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={onPage(pathname, n.href) ? "active" : ""}
                    title={collapsed ? n.label : undefined}
                    aria-current={onPage(pathname, n.href) ? "page" : undefined}
                    onClick={() => {
                      setMenuOpen(false);
                      setFind("");
                    }}
                  >
                    <span className="side-icon" aria-hidden>
                      <NavIcon name={n.icon ?? n.href} />
                    </span>
                    <span className="side-label">{n.label}</span>
                    {!!n.badge && <span className="side-badge">{n.badge}</span>}
                  </Link>
                ))}
              </div>
            );
          })}
          {q && shown.length === 0 && <p className="side-empty">{tr("No page matches.", "ບໍ່ພົບໜ້າ.")}</p>}
        </nav>
        {user && (
          <div className="side-user">
            <span className="avatar">{user.slice(0, 2)}</span>
            <div className="side-user-text">
              <b>{user}</b>
              <span>{ROLE_LABELS[role] ?? role}</span>
            </div>
            <span className="side-prefs">
              <ThemeToggle />
              <LangToggle onLight />
            </span>
            <PushToggle />
            <button type="button" className="side-icon-btn" onClick={() => setPwOpen(true)} title={tr("Change password", "ປ່ຽນລະຫັດຜ່ານ")} aria-label={tr("Change password", "ປ່ຽນລະຫັດຜ່ານ")}>
              <NavIcon name="lock" size={18} />
            </button>
            <button type="button" className="side-icon-btn" onClick={signOut} title={tr("Sign out", "ອອກຈາກລະບົບ")} aria-label={tr("Sign out", "ອອກຈາກລະບົບ")}>
              <NavIcon name="logout" size={18} />
            </button>
          </div>
        )}
      </aside>
      <ChangePasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />

      <div className="hr-page">
        <header className="page-head">
          <button type="button" className="side-toggle" onClick={() => setMenuOpen(true)} aria-label={tr("Menu", "ເມນູ")}>
            <NavIcon name="menu" />
          </button>
          <div className="page-head-title">
            <div className="page-kicker">{currentGroup ? currentGroup.label : `Yorsys ${WS_LABEL[workspace][0]}`}</div>
            <h1>{current ? current.label : ""}</h1>
          </div>
          <div className="page-head-right">
            <div className="property-pill">
              <NavIcon name="pin" size={16} />
              {scope}
            </div>
            {bell && (
              <Link href={bell.href} className="bell" title={bell.title}>
                <NavIcon name="bell" />
                {bell.count > 0 && <span className="bell-count">{bell.count}</span>}
              </Link>
            )}
            <ThemeToggle />
            <LangToggle onLight />
            {user && (
              <div className="head-user">
                <span className="avatar">{user.slice(0, 2)}</span>
                <div>
                  <b>{user}</b>
                  <span>{ROLE_LABELS[role] ?? role}</span>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="hr-main">{children}</main>
      </div>
      <nav className="tab-bar" aria-label={tr("Quick menu", "ເມນູດ່ວນ")}>
        {pickTabs(workspace, items).map((n) => (
          <Link key={n.href} href={n.href} className={onPage(pathname, n.href) ? "active" : ""} aria-current={onPage(pathname, n.href) ? "page" : undefined}>
            <span className="tab-icon">
              <NavIcon name={n.icon ?? n.href} size={21} />
              {!!n.badge && <i className="tab-badge">{n.badge}</i>}
            </span>
            <span className="tab-label">{n.label}</span>
          </Link>
        ))}
        <button type="button" onClick={() => setMenuOpen(true)} className={menuOpen ? "active" : ""}>
          <span className="tab-icon">
            <NavIcon name="menu" size={21} />
          </span>
          <span className="tab-label">{tr("Menu", "ເມນູ")}</span>
        </button>
      </nav>
    </div>
  );
}
