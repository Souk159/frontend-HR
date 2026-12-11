"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { tr } from "@/lib/i18n";
import { DataState } from "@/components/ui";
import { WorkspaceShell, onPage, useWorkspaces } from "@/components/shell/WorkspaceShell";
import { useBillable, usePlans, useTeamNotes } from "@/features/inventory/api";

const nav = () => [
  { href: "/purchasing/plans", label: tr("Procurement plans", "ແຜນຈັດຊື້"), group: "buy" },
  { href: "/purchasing/bill", label: tr("Create bill", "ສ້າງໃບບິນ"), group: "buy" },
  { href: "/purchasing/payments", label: tr("Payment status", "ສະຖານະການຈ່າຍເງິນ"), group: "buy" },
  { href: "/purchasing/notifications", label: tr("Team notifications", "ການແຈ້ງເຕືອນທີມ"), group: "notes" },
];

/** The Purchasing workspace: buy what was approved, bill it, follow its payment. */
export function PurchasingShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const ws = useWorkspaces();
  const has = !!ws.data?.workspaces.some((w) => w.id === "purchasing");
  const plans = usePlans();
  const billable = useBillable();
  const notes = useTeamNotes();
  const toBuy = (plans.data?.plans ?? []).filter((p) => p.status === "approved").reduce((n, p) => n + p.items.filter((i) => !i.bought_at).length, 0);
  const toBill = billable.data?.plan_items.length ?? 0;
  const unread = (notes.data ?? []).filter((n) => !n.read).length;
  useEffect(() => {
    if (!ws.data) return;
    if (!has) return router.replace("/");
    if (!nav().some((n) => onPage(pathname, n.href))) router.replace("/purchasing/plans");
  }, [ws.data, has, pathname, router]);
  return (
    <WorkspaceShell
      workspace="purchasing"
      subtitle={tr("Buying for the group", "ຈັດຊື້ໃຫ້ກຸ່ມ")}
      groups={[{ id: "buy", label: tr("Buying", "ການຈັດຊື້") }, { id: "notes", label: tr("Notifications", "ການແຈ້ງເຕືອນ") }]}
      items={nav().map((n) => ({ ...n, badge: n.href === "/purchasing/plans" ? toBuy : n.href === "/purchasing/bill" ? toBill : n.href === "/purchasing/notifications" ? unread : 0 }))}
      scope={tr("Yorlapa Group — all properties", "Yorlapa Group — ທຸກຣີສອດ")}
      bell={{ href: "/purchasing/notifications", count: unread, title: tr("Team notifications", "ການແຈ້ງເຕືອນທີມ") }}
    >
      {ws.isLoading || ws.isError || !has ? (
        <div className="subview"><DataState loading={ws.isLoading || (!!ws.data && !has)} error={ws.error}>{null}</DataState></div>
      ) : (
        children
      )}
    </WorkspaceShell>
  );
}
