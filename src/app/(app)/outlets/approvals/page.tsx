"use client";

import { useState } from "react";
import { DataState, EmptyRow, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, fmtTime, lak } from "@/lib/format";
import { useBillLines, useCorrections, useDecideCorrection, type Correction } from "@/features/outlets/api";

const lines = (s: Correction["before"] | undefined) => (s?.lines ?? []).filter((l) => l.status !== "cancelled").map((l) => `${l.qty} × ${l.name}`).join(", ") || "—";

/** v249 Approvals: bill correction and delete requests from Sell history — edit if needed, then approve or deny. */
export default function ApprovalsPage() {
  const pend = useCorrections(false);
  const all = useCorrections(true);
  const decide = useDecideCorrection();
  const dlg = useDialogs();
  const [editing, setEditing] = useState<Correction | null>(null);
  async function run(c: Correction, decision: "approved" | "denied") {
    if (decision === "approved" && c.kind === "void" && !window.confirm(tr(`Delete the whole bill ${c.bill_no}? The money is refunded on the books.`, `ລຶບທັງບິນ ${c.bill_no}? ເງິນຈະຄືນໃນບັນຊີ.`))) return;
    try {
      await decide.mutateAsync({ id: c.id, decision });
      dlg.success(decision === "approved" ? tr("Approved — the bill is updated", "ອະນຸມັດແລ້ວ — ບິນອັບເດດແລ້ວ") : tr("Denied — the bill stays as it was", "ປະຕິເສດແລ້ວ — ບິນຄືເກົ່າ"), c.bill_no);
    } catch (e) {
      dlg.error(tr("Could not decide", "ຕັດສິນບໍ່ໄດ້"), e);
    }
  }
  const done = (all.data ?? []).filter((c) => c.status !== "pending");
  return (
    <div className="subview">
      <Lede>{tr("Bill correction and delete requests from Sell history. Edit the correction if needed, then approve or deny — every decision lands in the Bill change requests log the Accountant sees. The tills get the change at their next sync.", "ຄຳຂໍແກ້ ຫຼື ລຶບບິນ ຈາກປະຫວັດການຂາຍ. ແກ້ໄດ້ກ່ອນ ແລ້ວອະນຸມັດ ຫຼື ປະຕິເສດ — ທຸກການຕັດສິນ ລົງບັນທຶກທີ່ບັນຊີເຫັນ. ເຄື່ອງຂາຍໄດ້ຮັບການປ່ຽນແປງ ຕອນ sync ເທື່ອຕໍ່ໄປ.")}</Lede>
      <DataState loading={pend.isLoading} error={pend.error}>
        {(pend.data ?? []).length === 0 && <p className="empty">{tr("Nothing to decide.", "ບໍ່ມີຫຍັງລໍຖ້າຕັດສິນ.")}</p>}
        {(pend.data ?? []).map((c) => (
          <div className="card" key={c.id}>
            <div className="fin-card-h">
              <h3>{c.kind === "void" ? tr("Delete whole bill", "ລຶບທັງບິນ") : tr("Bill correction", "ແກ້ບິນ")} — {c.bill_no}</h3>
              <span className="c-soft">{[c.table, c.outlet].filter(Boolean).join(" · ")} · {c.requested_name} · {fmtDate(c.created_at.slice(0, 10))} {fmtTime(c.created_at)}</span>
              <b className="mono">{lak(c.bill_total)}</b>
            </div>
            <p style={{ margin: "0 0 10px" }}>“{c.reason}”</p>
            <div className="modal-actions" style={{ justifyContent: "flex-start" }}>
              {c.kind === "edit" && <button type="button" className="mini-btn" onClick={() => setEditing(c)}>✏ {tr("Edit the correction", "ແກ້ການແກ້ໄຂ")}</button>}
              <button type="button" className="submit-btn" disabled={decide.isPending} onClick={() => run(c, "approved")}>{tr("Approve", "ອະນຸມັດ")}</button>
              <button type="button" className="mini-btn flag" disabled={decide.isPending} onClick={() => run(c, "denied")}>{tr("Deny", "ປະຕິເສດ")}</button>
            </div>
          </div>
        ))}
      </DataState>
      <div className="card">
        <h3 className="dash-h">{tr("Decided", "ຕັດສິນແລ້ວ")}</h3>
        <Table head={[tr("Date", "ວັນທີ"), tr("Receipt", "ເລກບິນ"), tr("Request", "ຄຳຂໍ"), tr("Before", "ກ່ອນ"), tr("After", "ຫຼັງ"), tr("Decision", "ການຕັດສິນ")]}>
          {done.length === 0 && <EmptyRow cols={6}>{tr("Nothing decided yet.", "ຍັງບໍ່ມີ.")}</EmptyRow>}
          {done.map((c) => (
            <tr key={c.id}>
              <td>{fmtDate(c.created_at.slice(0, 10))}</td>
              <td className="mono">{c.bill_no}<div className="hint">{c.outlet}</div></td>
              <td>{c.kind === "void" ? tr("Delete", "ລຶບ") : tr("Edit", "ແກ້")}<div className="hint">{c.reason}</div></td>
              <td className="hint">{lines(c.before)}<br /><b className="mono">{lak(c.before?.total ?? 0)}</b></td>
              <td className="hint">{c.status !== "approved" ? "—" : c.kind === "void" ? tr("Deleted", "ລຶບແລ້ວ") : <>{lines(c.after)}<br /><b className="mono">{lak(c.after?.total ?? 0)}</b></>}</td>
              <td>{c.status === "approved" ? <span className="tag-ok">{tr("Approved", "ອະນຸມັດ")}</span> : <span className="tag-low">{tr("Denied", "ປະຕິເສດ")}</span>}<div className="hint">{c.decided_name}</div></td>
            </tr>
          ))}
        </Table>
      </div>
      <Modal wide open={!!editing} onClose={() => setEditing(null)} title={editing ? tr(`Edit receipt ${editing.bill_no}`, `ແກ້ບິນ ${editing.bill_no}`) : ""}>
        {editing && <EditCorrection key={editing.id} c={editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

function EditCorrection({ c, onDone }: { c: Correction; onDone: () => void }) {
  const ls = useBillLines(c.bill_id);
  const decide = useDecideCorrection();
  const dlg = useDialogs();
  const asked = new Map((c.proposed.lines ?? []).map((l) => [l.id, l.qty]));
  const [qty, setQty] = useState<Record<string, number>>({});
  const value = (id: string, cur: number) => qty[id] ?? asked.get(id) ?? cur;
  const total = (ls.data ?? []).reduce((s, l) => s + value(l.id, l.qty) * l.price, 0);
  async function approve() {
    const lines = (ls.data ?? []).map((l) => ({ id: l.id, qty: value(l.id, l.qty) })).filter((l, i) => l.qty !== (ls.data ?? [])[i].qty);
    if (!lines.length) return dlg.error(tr("Nothing changed", "ບໍ່ມີຫຍັງປ່ຽນ"), tr("Change a quantity, or deny the request.", "ປ່ຽນຈຳນວນ ຫຼື ປະຕິເສດຄຳຂໍ."));
    if ((ls.data ?? []).every((l) => value(l.id, l.qty) === 0)) return dlg.error(tr("Every item was removed", "ລຶບທຸກລາຍການ"), tr("Deny this and ask for a delete request instead.", "ປະຕິເສດ ແລ້ວໃຫ້ຂໍລຶບທັງບິນແທນ."));
    try {
      await decide.mutateAsync({ id: c.id, decision: "approved", proposed: { lines } });
      onDone();
      dlg.success(tr("Approved — the bill is updated", "ອະນຸມັດແລ້ວ — ບິນອັບເດດແລ້ວ"), c.bill_no);
    } catch (e) {
      dlg.error(tr("Could not approve", "ອະນຸມັດບໍ່ໄດ້"), e);
    }
  }
  return (
    <DataState loading={ls.isLoading} error={ls.error}>
      <div className="modal-form">
        <p className="hint" style={{ marginTop: 0 }}>“{c.reason}” — {c.requested_name}</p>
        <Table head={[tr("Item", "ລາຍການ"), tr("Price", "ລາຄາ"), tr("On the bill", "ໃນບິນ"), tr("Change to", "ປ່ຽນເປັນ")]}>
          {(ls.data ?? []).map((l) => (
            <tr key={l.id}>
              <td>{l.name}</td><td className="mono">{lak(l.price)}</td><td className="mono">{l.qty}</td>
              <td><input type="number" min={0} max={l.qty} className="fin-num" value={value(l.id, l.qty)} onChange={(e) => setQty({ ...qty, [l.id]: Math.max(0, Math.min(l.qty, Number(e.target.value) || 0)) })} /></td>
            </tr>
          ))}
        </Table>
        <p className="hint">{tr(`Items after the change: ${lak(total)} (before service charge, VAT and discount)`, `ລາຍການຫຼັງແກ້: ${lak(total)} (ກ່ອນຄ່າບໍລິການ, VAT ແລະ ສ່ວນຫຼຸດ)`)}</p>
        <div className="modal-actions">
          <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
          <button type="button" className="submit-btn" disabled={decide.isPending} onClick={approve}>{tr("Approve with this correction", "ອະນຸມັດຕາມນີ້")}</button>
        </div>
      </div>
    </DataState>
  );
}
