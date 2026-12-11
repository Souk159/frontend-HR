"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { tr } from "@/lib/i18n";
import { DataState } from "@/components/ui";
import { WorkspaceShell, onPage, useWorkspaces } from "@/components/shell/WorkspaceShell";
import { useHodRequests } from "@/features/outlets/api";

const nav = () => [{ href: "/hod", label: tr("My department approvals", "ການອະນຸມັດພະແນກ"), group: "approvals" }];

/** v249 hod-other: a Head of Department signs their own department's requests. */
export function HodShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const ws = useWorkspaces();
  const has = !!ws.data?.workspaces.some((w) => w.id === "hod");
  const waiting = useHodRequests(false);
  useEffect(() => {
    if (!ws.data) return;
    if (!has) return router.replace("/");
    if (!nav().some((n) => onPage(pathname, n.href))) router.replace("/hod");
  }, [ws.data, has, pathname, router]);
  return (
    <WorkspaceShell
      workspace="hod"
      subtitle={tr("Head of Department", "ຫົວໜ້າພະແນກ")}
      groups={[{ id: "approvals", label: tr("Approvals", "ການອະນຸມັດ") }]}
      items={nav().map((n) => ({ ...n, badge: waiting.data?.length ?? 0 }))}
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
