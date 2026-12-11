"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { tr } from "@/lib/i18n";
import { DataState } from "@/components/ui";
import { WorkspaceShell, onPage, useWorkspaces } from "@/components/shell/WorkspaceShell";

const nav = () => [
  { href: "/admin/accounts", label: tr("Staff accounts", "ບັນຊີພະນັກງານ"), group: "users" },
  { href: "/admin/setup", label: tr("Outlets & departments", "ຈຸດຂາຍ ແລະ ພະແນກ"), group: "setup" },
  { href: "/admin/approval-settings", label: tr("Approval settings", "ການຕັ້ງຄ່າອະນຸມັດ"), group: "setup" },
];

/** v249 "Yorsys Admin": logins, the shared lists every workspace reads, and who approves what. */
export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const ws = useWorkspaces();
  const has = !!ws.data?.workspaces.some((w) => w.id === "admin");
  useEffect(() => {
    if (!ws.data) return;
    if (!has) return router.replace("/");
    if (!nav().some((n) => onPage(pathname, n.href))) router.replace("/admin/accounts");
  }, [ws.data, has, pathname, router]);
  return (
    <WorkspaceShell
      workspace="admin"
      subtitle={tr("User management & set-up", "ຈັດການຜູ້ໃຊ້ ແລະ ຕັ້ງຄ່າ")}
      groups={[
        { id: "users", label: tr("Users", "ຜູ້ໃຊ້") },
        { id: "setup", label: tr("Setup", "ການຕັ້ງຄ່າ") },
      ]}
      items={nav().map((n) => ({ ...n, badge: 0 }))}
      scope={tr("Yorlapa Group — all properties", "Yorlapa Group — ທຸກຣີສອດ")}
    >
      {ws.isLoading || ws.isError || !has ? (
        <div className="subview"><DataState loading={ws.isLoading || (!!ws.data && !has)} error={ws.error}>{null}</DataState></div>
      ) : (
        children
      )}
    </WorkspaceShell>
  );
}
