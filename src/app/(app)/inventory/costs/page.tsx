"use client";

import { useState } from "react";
import { DataState, EmptyRow, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { useCostsOut, useInvStructure, useSendCostsOut } from "@/features/inventory/api";

const srcLabel = (s: string) => ({ direct: tr("Used directly", "ໃຊ້ໂດຍກົງ"), shortfall: tr("Count shortfall", "ນັບແລ້ວຂາດ"), damaged: tr("Damaged", "ເສຍຫາຍ"), expired: tr("Expired", "ໝົດອາຍຸ") })[s] ?? s;

/** v249 Send cost to Accountant: direct use, count shortfalls and write-offs → Finance → Cost messages. */
export default function CostsPage() {
  const list = useCostsOut();
  const structure = useInvStructure();
  const send = useSendCostsOut();
  const dlg = useDialogs();
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [lines, setLines] = useState<Record<string, string>>({});
  const waiting = (list.data ?? []).filter((c) => !c.sent_at);
  const sent = (list.data ?? []).filter((c) => c.sent_at);
  const tickedTotal = waiting.filter((c) => ticked.has(c.id)).reduce((s, c) => s + c.amount, 0);
  async function submit() {
    try {
      const res = await send.mutateAsync({ ids: [...ticked], lines: Object.fromEntries(Object.entries(lines).filter(([id]) => ticked.has(id))) });
      setTicked(new Set());
      dlg.success(tr("Sent to the Accountant", "ສົ່ງໃຫ້ບັນຊີແລ້ວ"), tr(`${res.sent} cost(s) are now in Finance → Cost messages.`, `${res.sent} ລາຍການ ຢູ່ໃນ ບັນຊີ → ຂໍ້ຄວາມຕົ້ນທຶນ ແລ້ວ.`));
    } catch (e) {
      dlg.error(tr("Could not send", "ສົ່ງບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="subview">
      <Lede>{tr("Stock that left without being sold is a cost: used directly, count shortfalls, damaged and expired goods. Check the cost line, then send — they arrive in Finance → Cost messages.", "ສະຕັອກທີ່ອອກໄປໂດຍບໍ່ໄດ້ຂາຍ ແມ່ນຕົ້ນທຶນ: ໃຊ້ໂດຍກົງ, ນັບແລ້ວຂາດ, ເສຍຫາຍ ແລະ ໝົດອາຍຸ. ກວດລາຍການຕົ້ນທຶນ ແລ້ວສົ່ງ — ຈະໄປຢູ່ ບັນຊີ → ຂໍ້ຄວາມຕົ້ນທຶນ.")}</Lede>
      <DataState loading={list.isLoading} error={list.error}>
        <div className="card">
          <h3 className="dash-h">{tr("Waiting to be sent", "ລໍຖ້າສົ່ງ")} <span>{tr(`${waiting.length} items`, `${waiting.length} ລາຍການ`)}</span></h3>
          <Table head={["", tr("Date", "ວັນທີ"), tr("What", "ລາຍການ"), tr("Outlet", "ຈຸດ"), tr("Cost line", "ລາຍການຕົ້ນທຶນ"), tr("Amount", "ຈຳນວນເງິນ")]}>
            {waiting.length === 0 && <EmptyRow cols={6}>{tr("Nothing waiting.", "ບໍ່ມີຫຍັງລໍຖ້າ.")}</EmptyRow>}
            {waiting.map((c) => (
              <tr key={c.id}>
                <td><input type="checkbox" className="fin-switch" checked={ticked.has(c.id)} onChange={(e) => { const n = new Set(ticked); if (e.target.checked) n.add(c.id); else n.delete(c.id); setTicked(n); }} /></td>
                <td>{fmtDate(c.date)}</td>
                <td>{c.what}<div className="hint">{srcLabel(c.source)}</div></td>
                <td>{c.outlet || "—"}</td>
                <td>
                  <select value={lines[c.id] ?? c.line_id ?? ""} onChange={(e) => setLines({ ...lines, [c.id]: e.target.value })}>
                    <option value="">{tr("— pick —", "— ເລືອກ —")}</option>
                    {(structure.data ?? []).filter((s) => s.kind !== "rev").map((s) => (
                      <optgroup key={s.id} label={s.title}>{s.lines.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</optgroup>
                    ))}
                  </select>
                </td>
                <td className="mono">{lak(c.amount)}</td>
              </tr>
            ))}
          </Table>
          <div className="modal-actions">
            <button type="button" className="mini-btn" disabled={!waiting.length} onClick={() => setTicked(new Set(waiting.map((c) => c.id)))}>{tr("Tick all", "ໝາຍທັງໝົດ")}</button>
            <button type="button" className="submit-btn" disabled={!ticked.size || send.isPending} onClick={submit}>{tr(`Send to Accountant — ${lak(tickedTotal)}`, `ສົ່ງໃຫ້ບັນຊີ — ${lak(tickedTotal)}`)}</button>
          </div>
        </div>
        <div className="card">
          <h3 className="dash-h">{tr("Sent", "ສົ່ງແລ້ວ")}</h3>
          <Table head={[tr("Date", "ວັນທີ"), tr("What", "ລາຍການ"), tr("Cost line", "ລາຍການຕົ້ນທຶນ"), tr("Amount", "ຈຳນວນເງິນ"), tr("Sent by", "ສົ່ງໂດຍ")]}>
            {sent.length === 0 && <EmptyRow cols={5}>{tr("Nothing sent yet.", "ຍັງບໍ່ໄດ້ສົ່ງ.")}</EmptyRow>}
            {sent.map((c) => (
              <tr key={c.id}><td>{fmtDate(c.date)}</td><td>{c.what}</td><td>{c.line || "—"}</td><td className="mono">{lak(c.amount)}</td><td>{c.sent_by} · {fmtDate(c.sent_at?.slice(0, 10))}</td></tr>
            ))}
          </Table>
        </div>
      </DataState>
    </div>
  );
}
