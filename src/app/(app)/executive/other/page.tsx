"use client";

import { useState } from "react";
import { DataState, Field, Lede } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useOtherRequests } from "@/features/outlets/api";
import { RequestsTable } from "@/features/outlets/fnb";
import { Tabs } from "@/features/finance/components";

type Tab = "wait" | "all";

/** v249 Other approvals: menu items, add-ons, recipes and tables asked for by the departments. */
export default function ExecOther() {
  const [tab, setTab] = useState<Tab>("wait");
  const [dept, setDept] = useState("");
  const r = useOtherRequests(dept, tab === "all");
  const rows = (r.data ?? []).filter((x) => tab === "all" || x.sign_as);
  return (
    <div className="subview">
      <Lede>{tr("Requests from the departments that need a manager's signature before they take effect.", "ຄຳຂໍຈາກພະແນກຕ່າງໆ ທີ່ຕ້ອງມີລາຍເຊັນຜູ້ຈັດການ ກ່ອນຈະມີຜົນ.")}</Lede>
      <Tabs<Tab> value={tab} onChange={setTab} items={[["wait", tr("Waiting for me", "ລໍຖ້າຂ້ອຍ")], ["all", tr("History", "ປະຫວັດ")]]} />
      <div className="land-row">
        <Field label={tr("Department", "ພະແນກ")}>
          <select value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="">{tr("All departments", "ທຸກພະແນກ")}</option>
            <option value="fnb">{tr("Food & Beverage", "ອາຫານ ແລະ ເຄື່ອງດື່ມ")}</option>
          </select>
        </Field>
      </div>
      <DataState loading={r.isLoading} error={r.error}>
        <RequestsTable rows={rows} />
      </DataState>
    </div>
  );
}
