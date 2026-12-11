"use client";

import { useState } from "react";
import { DataState, Lede } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { usePlans } from "@/features/inventory/api";
import { PlanCard } from "@/features/inventory/purchasing";
import { Tabs } from "@/features/finance/components";

type Tab = "wait" | "open" | "done";

/** v249 Sign plans: procurement plans waiting for the GM / COO / CEO signature. */
export default function ExecSign() {
  const p = usePlans();
  const [tab, setTab] = useState<Tab>("wait");
  const list = p.data?.plans ?? [];
  const wait = list.filter((x) => x.can_sign);
  const open = list.filter((x) => !x.can_sign && x.stage >= 0 && x.stage < 3);
  const done = list.filter((x) => x.stage === 3 || x.stage < 0);
  const shown = tab === "wait" ? wait : tab === "open" ? open : done;
  return (
    <div className="subview">
      <Lede>{tr("Procurement plans that need your signature. The signers and whether all or any one must sign are set in “Who approves what”.", "ແຜນຈັດຊື້ທີ່ຕ້ອງການລາຍເຊັນເຈົ້າ. ຜູ້ເຊັນ ແລະ ຕ້ອງເຊັນທຸກຄົນ ຫຼື ຄົນໃດຄົນໜຶ່ງ ຕັ້ງໄວ້ໃນ “ກົດການອະນຸມັດ”.")}</Lede>
      <Tabs<Tab> value={tab} onChange={setTab} items={[
        ["wait", <>{tr("Waiting for me", "ລໍຖ້າຂ້ອຍ")}{wait.length > 0 && <span className="fin-count">{wait.length}</span>}</>],
        ["open", tr("In progress", "ກຳລັງດຳເນີນ")],
        ["done", tr("Finished", "ສຳເລັດ / ປະຕິເສດ")],
      ]} />
      <DataState loading={p.isLoading} error={p.error}>
        {shown.length ? shown.map((x) => <PlanCard key={x.id} p={x} mode="inventory" />) : <p className="empty">{tab === "wait" ? tr("Nothing waiting for your signature.", "ບໍ່ມີຫຍັງລໍຖ້າລາຍເຊັນເຈົ້າ.") : tr("Nothing here.", "ບໍ່ມີລາຍການ.")}</p>}
      </DataState>
    </div>
  );
}
