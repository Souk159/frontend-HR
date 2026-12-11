"use client";

import { DataState, EmptyRow, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { useImbalanceAction, useImbalance, type Imbalance } from "@/features/inventory/api";
import { qty } from "@/features/inventory/components";

/** v249 Stock imbalance: system vs. counted. Balancing fixes the system; a shortfall becomes a loss for the Accountant. */
export default function ImbalancePage() {
  const list = useImbalance();
  const act = useImbalanceAction();
  const dlg = useDialogs();
  async function run(r: Imbalance, action: "balance" | "ask" | "dismiss") {
    let question: string | undefined;
    if (action === "ask") {
      const qn = window.prompt(tr("Your question to whoever counted (e.g. did you count the crates in the back?)", "ຄຳຖາມເຖິງຜູ້ນັບ (ເຊັ່ນ ນັບລັງຢູ່ຫ້ອງຫຼັງນຳບໍ?)"), r.question);
      if (!qn) return;
      question = qn;
    }
    if (action === "balance" && !window.confirm(tr(`Set ${r.name} at ${r.outlet} to the counted ${qty(r.counted)} ${r.unit}?${r.diff < 0 ? " The shortfall goes to the Accountant as a loss." : ""}`, `ປັບ ${r.name} ຢູ່ ${r.outlet} ເປັນ ${qty(r.counted)} ${r.unit} ຕາມການນັບ?${r.diff < 0 ? " ສ່ວນທີ່ຂາດ ຈະສົ່ງໃຫ້ບັນຊີເປັນການສູນເສຍ." : ""}`))) return;
    try {
      await act.mutateAsync({ id: r.id, action, question });
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="subview">
      <Lede>{tr("System stock vs. what was actually counted. “Balance to real count” fixes the system; a shortfall becomes a loss that waits on Send cost to Accountant.", "ສະຕັອກໃນລະບົບ ທຽບກັບທີ່ນັບໄດ້ແທ້. “ປັບຕາມການນັບ” ແກ້ລະບົບ; ສ່ວນທີ່ຂາດ ກາຍເປັນການສູນເສຍ ລໍຖ້າສົ່ງໃຫ້ບັນຊີ.")}</Lede>
      <DataState loading={list.isLoading} error={list.error}>
        <Table head={[tr("Item", "ສິນຄ້າ"), tr("Outlet", "ຈຸດ"), tr("System", "ລະບົບ"), tr("Counted", "ນັບໄດ້"), tr("Difference", "ຜົນຕ່າງ"), tr("Value", "ມູນຄ່າ"), ""]}>
          {(list.data ?? []).length === 0 && <EmptyRow cols={7}>{tr("Every count matches the system.", "ທຸກການນັບກົງກັບລະບົບ.")}</EmptyRow>}
          {(list.data ?? []).map((r) => (
            <tr key={r.id}>
              <td><b>{r.name}</b><div className="hint">{tr(`counted ${fmtDate(r.counted_on)} by ${r.by}`, `ນັບ ${fmtDate(r.counted_on)} ໂດຍ ${r.by}`)}</div>{r.question && <div className="hint">❓ {r.question} — {r.asked_by}</div>}</td>
              <td>{r.outlet}</td>
              <td className="mono">{qty(r.system)} {r.unit}</td>
              <td className="mono">{qty(r.counted)} {r.unit}</td>
              <td className={`mono ${r.diff < 0 ? "c-clay" : "c-moss"}`}>{r.diff > 0 ? "+" : ""}{qty(r.diff)}</td>
              <td className="mono">{lak(r.value)}</td>
              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                <button type="button" className="submit-btn" onClick={() => run(r, "balance")}>{tr("Balance to real count", "ປັບຕາມການນັບ")}</button>{" "}
                <button type="button" className="mini-btn" onClick={() => run(r, "ask")}>{tr("Ask", "ຖາມ")}</button>
                <button type="button" className="mini-btn flag" onClick={() => run(r, "dismiss")}>{tr("Keep system", "ໃຊ້ຕາມລະບົບ")}</button>
              </td>
            </tr>
          ))}
        </Table>
      </DataState>
    </div>
  );
}
