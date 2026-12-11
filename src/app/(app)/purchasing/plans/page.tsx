"use client";

import { useState } from "react";
import { DataState, Lede } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { usePlans } from "@/features/inventory/api";
import { useWorkspaces } from "@/components/shell/WorkspaceShell";
import { PlanCard } from "@/features/inventory/purchasing";

/** v249 Purchasing: plans signed off, to buy. Mark each item purchased once it's actually bought. */
export default function PurchasingPlans() {
  const plans = usePlans();
  const ws = useWorkspaces();
  const [mine, setMine] = useState(false);
  const me = ws.data?.full_name ?? "";
  const list = (plans.data?.plans ?? []).filter((p) => p.status === "approved" && p.stage < 3 && (!mine || p.assignee === me));
  return (
    <div className="subview">
      <Lede>{tr("Plans from Inventory once they are signed off. Mark each item purchased once it's actually bought (with the real quantity and price) — Inventory takes it from there and receives it.", "ແຜນຈາກສາງ ທີ່ເຊັນອະນຸມັດແລ້ວ. ໝາຍແຕ່ລະລາຍການວ່າຊື້ແລ້ວ (ຈຳນວນ ແລະ ລາຄາຈິງ) — ສາງຈະຮັບເຂົ້າຕໍ່.")}</Lede>
      <label className="fin-check"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> {tr("Only plans assigned to me", "ສະເພາະແຜນທີ່ມອບໃຫ້ຂ້ອຍ")}</label>
      <DataState loading={plans.isLoading} error={plans.error}>
        {list.length === 0 ? <p className="empty">{tr("Nothing to buy right now.", "ຕອນນີ້ບໍ່ມີຫຍັງຕ້ອງຊື້.")}</p> : list.map((p) => <PlanCard key={p.id} p={p} mode="purchasing" />)}
      </DataState>
    </div>
  );
}
