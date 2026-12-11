"use client";

import { useState } from "react";
import { DataState, EmptyRow, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, fmtTime, lak } from "@/lib/format";
import { useWorkspaces } from "@/components/shell/WorkspaceShell";
import { useCfoCash, useCfoCount, type Handoff } from "@/features/outlets/api";

/** v249 CFO — Count cash: cash the Cashier Manager handed over; enter what was counted, any difference is kept. */
export default function CfoCashPage() {
  const list = useCfoCash();
  const ws = useWorkspaces();
  const canCount = ["cfo", "owner"].includes(ws.data?.role ?? "");
  const pend = (list.data ?? []).filter((h) => h.counted == null);
  const done = (list.data ?? []).filter((h) => h.counted != null);
  return (
    <div className="subview">
      <Lede>{tr("Cash the Cashier Manager has handed over (from till shift closes and the front desk). Count it, enter what you actually counted — any difference is recorded and the Cashier Manager is told.", "ເງິນສົດທີ່ຫົວໜ້າແຄັດເຊຍສົ່ງມາ (ຈາກການປິດກະ ແລະ ພະແນກຕ້ອນຮັບ). ນັບ ແລ້ວໃສ່ຈຳນວນທີ່ນັບໄດ້ແທ້ — ຖ້າຕ່າງ ຈະບັນທຶກໄວ້ ແລະ ແຈ້ງຫົວໜ້າແຄັດເຊຍ.")}</Lede>
      <DataState loading={list.isLoading} error={list.error}>
        <div className="card">
          <h3 className="dash-h">{tr("Waiting to be counted", "ລໍຖ້ານັບ")}</h3>
          <Table head={[tr("Handed over", "ສົ່ງເມື່ອ"), tr("From", "ຈາກ"), tr("Expected", "ຄາດວ່າ"), tr("Counted (₭)", "ນັບໄດ້ (₭)"), ""]}>
            {pend.length === 0 && <EmptyRow cols={5}>{tr("Nothing to count.", "ບໍ່ມີຫຍັງຕ້ອງນັບ.")}</EmptyRow>}
            {pend.map((h) => <CountRow key={h.id} h={h} canCount={canCount} />)}
          </Table>
        </div>
        <div className="card">
          <h3 className="dash-h">{tr("Counted", "ນັບແລ້ວ")}</h3>
          <Table head={[tr("Handed over", "ສົ່ງເມື່ອ"), tr("Counted on", "ນັບເມື່ອ"), tr("Expected", "ຄາດວ່າ"), tr("Counted", "ນັບໄດ້"), tr("Difference", "ຜົນຕ່າງ")]}>
            {done.length === 0 && <EmptyRow cols={5}>{tr("Nothing counted yet.", "ຍັງບໍ່ໄດ້ນັບ.")}</EmptyRow>}
            {done.map((h) => (
              <tr key={h.id}><td>{fmtDate(h.handed_at.slice(0, 10))}</td><td>{fmtDate(h.counted_at?.slice(0, 10))} · {h.counted_by}</td><td className="mono">{lak(h.amount)}</td><td className="mono">{lak(h.counted ?? 0)}</td>
                <td className={`mono ${(h.counted ?? 0) !== h.amount ? "c-clay" : "c-moss"}`}>{(h.counted ?? 0) === h.amount ? "✓" : lak((h.counted ?? 0) - h.amount)}{h.note && <div className="hint">{h.note}</div>}</td></tr>
            ))}
          </Table>
        </div>
      </DataState>
    </div>
  );
}

function CountRow({ h, canCount }: { h: Handoff; canCount: boolean }) {
  const count = useCfoCount();
  const dlg = useDialogs();
  const [v, setV] = useState(String(h.amount));
  const [note, setNote] = useState("");
  async function save() {
    try {
      const res = await count.mutateAsync({ id: h.id, counted: Number(v), note });
      dlg.success(res.difference === 0 ? tr("Counted — matches", "ນັບແລ້ວ — ກົງ") : tr("Counted — difference recorded", "ນັບແລ້ວ — ບັນທຶກຜົນຕ່າງແລ້ວ"), res.difference === 0 ? lak(h.amount) : lak(res.difference));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <tr>
      <td>{fmtDate(h.handed_at.slice(0, 10))} <span className="c-soft">{fmtTime(h.handed_at)}</span></td>
      <td>{h.handed_by}<div className="hint">{tr(`${h.items} handover(s)`, `${h.items} ລາຍການ`)}</div></td>
      <td className="mono">{lak(h.amount)}</td>
      <td><input type="number" min={0} className="fin-num wide" value={v} disabled={!canCount} onChange={(e) => setV(e.target.value)} />
        {Number(v) !== h.amount && <input style={{ marginTop: 4 }} placeholder={tr("Why is it different?", "ເປັນຫຍັງຈຶ່ງຕ່າງ?")} value={note} onChange={(e) => setNote(e.target.value)} />}</td>
      <td style={{ textAlign: "right" }}>{canCount ? <button type="button" className="submit-btn" disabled={count.isPending || Number(v) < 0} onClick={save}>{tr("Counted", "ນັບແລ້ວ")}</button> : <span className="hint">{tr("CFO only", "ສະເພາະ CFO")}</span>}</td>
    </tr>
  );
}
