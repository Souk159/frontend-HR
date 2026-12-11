"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { tr } from "@/lib/i18n";
import { DataState } from "@/components/ui";
import { WorkspaceShell, onPage, useWorkspaces } from "@/components/shell/WorkspaceShell";
import { useCashChain, useCorrections, useOtherRequests } from "@/features/outlets/api";

type Item = { href: string; label: string; group: string; roles?: string[] };
const nav = (): Item[] => [
  { href: "/outlets/dashboard", label: tr("Dashboard", "ໜ້າຫຼັກ"), group: "home" },
  { href: "/outlets/todo", label: tr("To-do list", "ລາຍການວຽກ"), group: "home" },
  { href: "/outlets/approvals", label: tr("Approvals", "ການອະນຸມັດ"), group: "team" },
  { href: "/outlets/staff", label: tr("Staff & access", "ພະນັກງານ ແລະ ສິດ"), group: "team" },
  { href: "/outlets/performance", label: tr("Performance", "ຜົນງານ"), group: "team" },
  { href: "/outlets/submit", label: tr("Submit to Accountant", "ສົ່ງໃຫ້ບັນຊີ"), group: "money" },
  { href: "/outlets/cash", label: tr("Cash handover", "ສົ່ງມອບເງິນສົດ"), group: "money" },
  { href: "/outlets/menu", label: tr("Menu editing", "ແກ້ໄຂເມນູ"), group: "menu", roles: ["fnb_manager", "owner", "admin", "gm", "coo", "ceo"] },
  { href: "/outlets/recipe", label: tr("Food recipe", "ສູດອາຫານ"), group: "menu", roles: ["fnb_manager", "owner", "admin", "gm", "coo", "ceo"] },
  { href: "/outlets/engineering", label: tr("Menu engineering", "ວິເຄາະເມນູ"), group: "menu", roles: ["fnb_manager", "owner", "admin", "gm", "coo", "ceo"] },
  { href: "/outlets/tables", label: tr("Edit table", "ແກ້ໄຂໂຕະ"), group: "team", roles: ["fnb_manager", "owner", "admin", "gm", "coo", "ceo"] },
  { href: "/outlets/products", label: tr("Product creation", "ສ້າງສິນຄ້າ"), group: "products", roles: ["cashier_manager", "owner", "admin", "gm", "coo", "ceo"] },
];

/** The Cashier Manager / F&B Manager back office (the till's manager work, on the web). */
export function OutletsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const ws = useWorkspaces();
  const has = !!ws.data?.workspaces.some((w) => w.id === "outlets");
  const role = ws.data?.role ?? "";
  const items = nav().filter((n) => !n.roles || n.roles.includes(role));
  const corr = useCorrections(false);
  const cash = useCashChain();
  const reqs = useOtherRequests("fnb", false);
  const toDecide = has ? (corr.data?.length ?? 0) : 0;
  const toSign = (reqs.data ?? []).filter((r) => r.sign_as);
  const signMenu = toSign.filter((r) => r.type !== "new_table").length;
  const signTables = toSign.length - signMenu;
  const cashWaiting = (cash.data?.items ?? []).filter((i) => (role === "fnb_manager" ? i.stage === "staff" : role === "cashier_manager" ? i.stage === "to_cm" : i.stage === "staff" || i.stage === "to_cm")).length;
  useEffect(() => {
    if (!ws.data) return;
    if (!has) return router.replace("/");
    if (!nav().some((n) => onPage(pathname, n.href))) router.replace("/outlets/dashboard");
  }, [ws.data, has, pathname, router]);
  const subtitle = role === "fnb_manager" ? tr("F&B Manager", "ຜູ້ຈັດການ F&B") : role === "cashier_manager" ? tr("Cashier Manager", "ຫົວໜ້າແຄັດເຊຍ") : tr("Cashier & F&B", "ແຄັດເຊຍ ແລະ F&B");
  return (
    <WorkspaceShell
      workspace="outlets"
      subtitle={subtitle}
      groups={[
        { id: "home", label: tr("Overview", "ພາບລວມ") },
        { id: "team", label: tr("Team", "ທີມງານ") },
        { id: "menu", label: tr("Menu", "ເມນູ") },
        { id: "money", label: tr("Money", "ການເງິນ") },
        { id: "products", label: tr("Products & stock", "ສິນຄ້າ ແລະ ສະຕັອກ") },
      ]}
      items={items.map((n) => ({ ...n, badge: n.href === "/outlets/approvals" ? toDecide : n.href === "/outlets/cash" ? cashWaiting : n.href === "/outlets/menu" ? signMenu : n.href === "/outlets/tables" ? signTables : 0 }))}
      scope={tr("Yorlapa Group — all outlets", "Yorlapa Group — ທຸກຈຸດຂາຍ")}
      bell={{ href: toDecide ? "/outlets/approvals" : cashWaiting ? "/outlets/cash" : signTables && !signMenu ? "/outlets/tables" : "/outlets/menu?tab=status", count: toDecide + cashWaiting + toSign.length, title: tr("Waiting for you", "ລໍຖ້າເຈົ້າ") }}
    >
      {ws.isLoading || ws.isError || !has ? (
        <div className="subview"><DataState loading={ws.isLoading || (!!ws.data && !has)} error={ws.error}>{null}</DataState></div>
      ) : (
        children
      )}
    </WorkspaceShell>
  );
}
