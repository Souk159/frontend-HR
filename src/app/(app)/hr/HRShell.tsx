"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useLang, tr } from "@/lib/i18n";
import { DataState } from "@/components/ui";
import { WorkspaceShell, onPage } from "@/components/shell/WorkspaceShell";
import { useApprovals, useHRAccess } from "@/features/hr/api";
import { allowedNav, homeHref, NAV_GROUPS } from "@/features/hr/nav";

/** The HR workspace in the shared frame: the screens this user's HR access opens. */
export function HRShell({ children }: { children: ReactNode }) {
  const { t } = useLang();
  const pathname = usePathname();
  const router = useRouter();
  const access = useHRAccess();
  const nav = allowedNav(access.data);
  const pending = useApprovals("pending", !!access.data?.can_approve);
  const pendingCount = pending.data?.length ?? 0;

  // /hr → the user's home (COO/CEO: Overview, others: first tab); a tab they may not open → home too
  useEffect(() => {
    if (!access.data || nav.length === 0) return;
    if (!nav.some((n) => onPage(pathname, n.href))) router.replace(homeHref(access.data, nav));
  }, [access.data, nav, pathname, router]);

  return (
    <WorkspaceShell
      workspace="hr"
      subtitle={access.data?.property ? access.data.property.name : tr("Human Resources", "ບຸກຄະລາກອນ")}
      groups={NAV_GROUPS.map((g) => ({ id: g.id, label: t(g.label) }))}
      items={nav.map((n) => ({ href: n.href, label: t(n.label), group: n.group, badge: n.href === "/hr/approvals" ? pendingCount : 0 }))}
      scope={access.data?.property ? access.data.property.name : tr("Yorlapa Group — all properties", "Yorlapa Group — ທຸກຣີສອດ")}
      bell={access.data?.can_approve ? { href: "/hr/approvals", count: pendingCount, title: tr("Waiting for approval", "ລໍຖ້າອະນຸມັດ") } : undefined}
    >
      {access.isError ? (
        <div className="subview">
          <DataState loading={false} error={access.error}>
            {null}
          </DataState>
        </div>
      ) : access.isLoading ? (
        <div className="subview">
          <DataState loading error={null}>
            {null}
          </DataState>
        </div>
      ) : nav.length === 0 ? (
        <div className="subview empty">
          {tr("No HR tab has been granted to you yet — ask the HR Manager (Manage HR Access).", "ທ່ານຍັງບໍ່ໄດ້ຮັບສິດເຂົ້າໜ້າໃດ — ຂໍ HR Manager (ໜ້າ ຈັດການສິດ HR).")}
        </div>
      ) : (
        children
      )}
    </WorkspaceShell>
  );
}
