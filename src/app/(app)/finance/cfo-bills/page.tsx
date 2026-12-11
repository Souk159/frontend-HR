"use client";

import { Lede } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useWorkspaces } from "@/components/shell/WorkspaceShell";
import { BillsView } from "@/features/inventory/purchasing";

/** v249 CFO — Credit & cash bills: every bill Purchasing / Inventory sends; the CFO pays credit bills with a bank slip. */
export default function CfoBillsPage() {
  const ws = useWorkspaces();
  const cfo = ["cfo", "owner"].includes(ws.data?.role ?? "");
  return (
    <div className="subview">
      <Lede>{tr("Every bill Purchasing and Inventory send arrives here — cash / debit bills are already paid; credit bills are owed to the supplier until the CFO marks them paid with a photo of the bank slip.", "ທຸກບິນທີ່ຈັດຊື້ ແລະ ສາງສົ່ງມາ — ບິນເງິນສົດ/ໂອນ ຈ່າຍແລ້ວ; ບິນສິນເຊື່ອ ຕິດໜີ້ຜູ້ສະໜອງ ຈົນກວ່າ CFO ໝາຍວ່າຈ່າຍແລ້ວ ພ້ອມຮູບສະລິບ.")}</Lede>
      <BillsView cfo={cfo} path="/fin/cfo/bills" />
    </div>
  );
}
