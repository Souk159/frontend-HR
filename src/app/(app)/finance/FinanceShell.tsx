"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { tr } from "@/lib/i18n";
import { DataState } from "@/components/ui";
import { WorkspaceShell, onPage, useWorkspaces } from "@/components/shell/WorkspaceShell";
import { useCostMessages, useRevenueMessages } from "@/features/finance/api";
import { financeGroups, financeNav } from "@/features/finance/nav";

/** The Finance workspace in the shared frame. */
export function FinanceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const ws = useWorkspaces();
  const fin = ws.data?.workspaces.find((w) => w.id === "finance");
  const addOnly = !!fin?.add_only;
  const assistant = addOnly ? (fin?.pages ?? { assets: false, costs: true, projects: false }) : null;
  const nav = fin ? financeNav(assistant, ws.data?.role) : [];
  const costMsgs = useCostMessages(false, !!fin && !addOnly);
  const revMsgs = useRevenueMessages(false, !!fin && !addOnly);
  const waiting = (costMsgs.data?.length ?? 0) + (revMsgs.data?.length ?? 0);

  // a screen this user may not open → their first screen (no Finance at all → home)
  const hasFinance = !!fin;
  useEffect(() => {
    if (!ws.data) return;
    if (!hasFinance) return router.replace("/");
    const hrefs = nav.map((n) => n.href);
    if (hrefs.length && !hrefs.some((h) => onPage(pathname, h))) router.replace(hrefs[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nav follows ws.data
  }, [ws.data, hasFinance, pathname, router]);

  const items = nav.map((n) => ({
    ...n,
    badge: n.href === "/finance/costs" ? costMsgs.data?.length : n.href === "/finance/revenue" ? revMsgs.data?.length : 0,
  }));

  return (
    <WorkspaceShell
      workspace="finance"
      subtitle={addOnly ? tr("Add-only access", "ເພີ່ມເທົ່ານັ້ນ") : tr("Accounting", "ບັນຊີ")}
      groups={financeGroups()}
      items={items}
      scope={tr("Yorlapa Group — all properties", "Yorlapa Group — ທຸກຣີສອດ")}
      bell={addOnly ? undefined : { href: (costMsgs.data?.length ?? 0) > 0 ? "/finance/costs?tab=msg" : "/finance/revenue?tab=msg", count: waiting, title: tr("Messages waiting to be added", "ຂໍ້ຄວາມລໍຖ້າບັນທຶກ") }}
    >
      {ws.isLoading || ws.isError || !fin ? (
        <div className="subview">
          <DataState loading={ws.isLoading || (!!ws.data && !fin)} error={ws.error}>
            {null}
          </DataState>
        </div>
      ) : (
        children
      )}
    </WorkspaceShell>
  );
}
