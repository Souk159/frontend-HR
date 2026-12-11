"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { tr } from "@/lib/i18n";
import { DataState } from "@/components/ui";
import { WorkspaceShell, onPage, useWorkspaces } from "@/components/shell/WorkspaceShell";
import { useWaiting } from "@/features/executive/api";

const GM = ["gm"];
const TOP = ["coo", "ceo", "owner", "admin"];
type Item = { href: string; label: string; group: string; roles: string[] };
const nav = (): Item[] => [
  { href: "/executive/dashboard", label: tr("GM dashboard", "ໜ້າຫຼັກ GM"), group: "home", roles: [...GM, "owner", "admin"] },
  { href: "/executive/hub", label: tr("Control centre", "ສູນຄວບຄຸມ"), group: "home", roles: TOP },
  { href: "/executive/overview", label: tr("Group overview", "ພາບລວມກຸ່ມ"), group: "home", roles: TOP },
  { href: "/executive/group", label: tr("Compare properties", "ທຽບຣີສອດ"), group: "home", roles: TOP },
  { href: "/executive/sign", label: tr("Sign plans", "ເຊັນແຜນຈັດຊື້"), group: "sign", roles: [...GM, ...TOP] },
  { href: "/executive/hr-approvals", label: tr("HR approvals", "ອະນຸມັດ HR"), group: "sign", roles: [...GM, ...TOP] },
  { href: "/executive/other", label: tr("Other approvals", "ອະນຸມັດອື່ນໆ"), group: "sign", roles: [...GM, ...TOP] },
  { href: "/executive/close", label: tr("Close the month", "ປິດເດືອນ"), group: "sign", roles: TOP },
  { href: "/executive/approval-settings", label: tr("Who approves what", "ກົດການອະນຸມັດ"), group: "sign", roles: TOP },
  { href: "/executive/bill-requests", label: tr("Bill change requests", "ຄຳຂໍແກ້ບິນ"), group: "money", roles: [...GM, ...TOP] },
  { href: "/executive/income", label: tr("Income statement", "ໃບລາຍງານຜົນ"), group: "money", roles: TOP },
  { href: "/executive/total-assets", label: tr("Total assets", "ຊັບສິນທັງໝົດ"), group: "money", roles: TOP },
  { href: "/executive/projects", label: tr("Projects", "ໂຄງການ"), group: "money", roles: [...GM, ...TOP] },
  { href: "/executive/coupons", label: tr("Coupons", "ຄູປອງ"), group: "money", roles: [...GM, ...TOP] },
  { href: "/executive/pms", label: tr("Rooms performance", "ຜົນງານຫ້ອງພັກ"), group: "ops", roles: [...GM, ...TOP] },
  { href: "/executive/hr-overview", label: tr("HR overview", "ພາບລວມ HR"), group: "ops", roles: TOP },
  { href: "/executive/audit", label: tr("Audit log", "ບັນທຶກການປ່ຽນແປງ"), group: "ops", roles: TOP },
];

/** v249 "Yorsys Executive": the GM's resort desk and the COO / CEO group view — sign-offs first. */
export function ExecutiveShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const ws = useWorkspaces();
  const has = !!ws.data?.workspaces.some((w) => w.id === "executive");
  const role = ws.data?.role ?? "";
  const items = nav().filter((n) => n.roles.includes(role));
  const w = useWaiting();
  const wt = has ? w.data : undefined;
  const badge: Record<string, number> = {
    "/executive/sign": wt?.plans ?? 0,
    "/executive/hr-approvals": wt?.hr ?? 0,
    "/executive/other": wt?.other ?? 0,
    "/executive/close": wt?.periods ?? 0,
    "/executive/bill-requests": wt?.bill_reqs ?? 0,
  };
  const total = (wt?.plans ?? 0) + (wt?.hr ?? 0) + (wt?.other ?? 0) + (wt?.periods ?? 0);
  const home = role === "gm" ? "/executive/dashboard" : "/executive/hub";
  useEffect(() => {
    if (!ws.data) return;
    if (!has) return router.replace("/");
    const role = ws.data.role ?? "";
    const mine = nav().filter((n) => n.roles.includes(role));
    if (!mine.some((n) => onPage(pathname, n.href))) router.replace(role === "gm" ? "/executive/dashboard" : "/executive/hub");
  }, [ws.data, has, pathname, router]);
  const subtitle = role === "gm" ? tr("General Manager", "ຜູ້ຈັດການທົ່ວໄປ") : role === "coo" ? "COO" : role === "ceo" ? "CEO" : tr("Executive", "ຜູ້ບໍລິຫານ");
  const firstWaiting = wt?.plans ? "/executive/sign" : wt?.hr ? "/executive/hr-approvals" : wt?.other ? "/executive/other" : wt?.periods ? "/executive/close" : home;
  return (
    <WorkspaceShell
      workspace="executive"
      subtitle={subtitle}
      groups={[
        { id: "home", label: tr("Overview", "ພາບລວມ") },
        { id: "sign", label: tr("Sign-offs", "ການເຊັນອະນຸມັດ") },
        { id: "money", label: tr("Money & projects", "ການເງິນ ແລະ ໂຄງການ") },
        { id: "ops", label: tr("Operations", "ການດຳເນີນງານ") },
      ]}
      items={items.map((n) => ({ ...n, badge: badge[n.href] ?? 0 }))}
      scope={role === "gm" ? tr("My resort", "ຣີສອດຂອງຂ້ອຍ") : tr("Yorlapa Group — all properties", "Yorlapa Group — ທຸກຣີສອດ")}
      bell={{ href: firstWaiting, count: total, title: tr("Waiting for your signature", "ລໍຖ້າລາຍເຊັນເຈົ້າ") }}
    >
      {ws.isLoading || ws.isError || !has ? (
        <div className="subview"><DataState loading={ws.isLoading || (!!ws.data && !has)} error={ws.error}>{null}</DataState></div>
      ) : (
        children
      )}
    </WorkspaceShell>
  );
}
