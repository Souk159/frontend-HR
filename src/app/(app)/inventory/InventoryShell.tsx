"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { tr } from "@/lib/i18n";
import { DataState } from "@/components/ui";
import { WorkspaceShell, onPage, useWorkspaces } from "@/components/shell/WorkspaceShell";
import { useImbalance } from "@/features/inventory/api";
import { inventoryGroups, inventoryNav } from "@/features/inventory/nav";

const STOCK_ONLY = ["/inventory/stock", "/inventory/count"];

/** The Inventory workspace in the shared frame. */
export function InventoryShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const ws = useWorkspaces();
  const has = !!ws.data?.workspaces.some((w) => w.id === "inventory");
  // Admin gave this role some outlets' stock: Stock level and Stock count only
  const stockOnly = !!ws.data?.workspaces.find((w) => w.id === "inventory")?.stock_only;
  const nav = inventoryNav().filter((n) => !stockOnly || STOCK_ONLY.includes(n.href));
  const imb = useImbalance(has && !stockOnly);
  const imbN = has ? (imb.data?.length ?? 0) : 0;

  useEffect(() => {
    if (!ws.data) return;
    if (!has) return router.replace("/");
    const only = !!ws.data.workspaces.find((w) => w.id === "inventory")?.stock_only;
    if (!inventoryNav().some((n) => (!only || STOCK_ONLY.includes(n.href)) && onPage(pathname, n.href))) router.replace(only ? "/inventory/stock" : "/inventory/dashboard");
  }, [ws.data, has, pathname, router]);

  return (
    <WorkspaceShell
      workspace="inventory"
      subtitle={stockOnly ? tr("Stock of my outlets", "ສະຕັອກຈຸດຂອງຂ້ອຍ") : tr("Stock & purchasing", "ສະຕັອກ ແລະ ຈັດຊື້")}
      groups={inventoryGroups()}
      items={nav.map((n) => ({ ...n, badge: n.href === "/inventory/imbalance" ? imbN : 0 }))}
      scope={tr("Yorlapa Group — all properties", "Yorlapa Group — ທຸກຣີສອດ")}
      bell={{ href: "/inventory/imbalance", count: imbN, title: tr("Counts that don't match", "ນັບແລ້ວບໍ່ກົງ") }}
    >
      {ws.isLoading || ws.isError || !has ? (
        <div className="subview">
          <DataState loading={ws.isLoading || (!!ws.data && !has)} error={ws.error}>
            {null}
          </DataState>
        </div>
      ) : (
        children
      )}
    </WorkspaceShell>
  );
}
