"use client";

import { useState } from "react";
import { DataState, Lede } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useHodRequests } from "@/features/outlets/api";
import { RequestsTable } from "@/features/outlets/fnb";
import { Tabs } from "@/features/finance/components";

type Tab = "wait" | "all";

/** v249 "My department approvals": requests from my own department waiting for my sign-off as HOD. */
export default function HodApprovals() {
  const [tab, setTab] = useState<Tab>("wait");
  const r = useHodRequests(tab === "all");
  return (
    <div className="subview">
      <Lede>
        {tr("Requests from your own department — a new menu item, a new table, a recipe change and the like — that need your sign-off as Head of Department before they go any further.", "ຄຳຂໍຈາກພະແນກຂອງເຈົ້າ — ເມນູໃໝ່, ໂຕະໃໝ່, ປ່ຽນສູດອາຫານ ແລະ ອື່ນໆ — ທີ່ຕ້ອງໃຫ້ເຈົ້າເຊັນໃນນາມຫົວໜ້າພະແນກ ກ່ອນຈະສົ່ງຕໍ່.")}
      </Lede>
      <Tabs<Tab> value={tab} onChange={setTab} items={[["wait", tr("Waiting for me", "ລໍຖ້າຂ້ອຍ")], ["all", tr("History", "ປະຫວັດ")]]} />
      <DataState loading={r.isLoading} error={r.error}>
        <RequestsTable rows={r.data ?? []} signBase="/hod/requests" />
      </DataState>
    </div>
  );
}
