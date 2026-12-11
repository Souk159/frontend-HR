"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useWorkspaces } from "@/components/shell/WorkspaceShell";
import { DataState } from "@/components/ui";

// Home: open the first workspace this user may use (HR, Finance, …)
export default function Home() {
  const router = useRouter();
  const ws = useWorkspaces();
  useEffect(() => {
    if (ws.data) router.replace(ws.data.workspaces[0]?.href ?? "/hr");
  }, [ws.data, router]);
  return (
    <div className="subview" style={{ padding: 40 }}>
      <DataState loading={!ws.error} error={ws.error}>
        {null}
      </DataState>
    </div>
  );
}
