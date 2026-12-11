"use client";

import { useState } from "react";
import { DataState, EmptyRow, Lede, Modal, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { useBillable, useCreateBill } from "@/features/inventory/api";
import { qty } from "@/features/inventory/components";
import { CreateBillForm } from "@/features/inventory/purchasing";

/** v249 Purchasing — Create bill: combine purchased items (even across plans) into one bill for the CFO. */
export default function PurchasingBill() {
  const b = useBillable();
  const create = useCreateBill();
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);
  const items = b.data?.plan_items ?? [];
  const sel = items.filter((i) => ticked.has(i.id));
  const total = sel.reduce((s, i) => s + i.total, 0);
  return (
    <div className="subview">
      <Lede>{tr("Every item marked purchased lands here. Tick one or more — even across different plans — and combine them into one bill. Cash / debit if it was paid now, credit if the supplier is owed. It goes to the CFO.", "ທຸກລາຍການທີ່ໝາຍວ່າຊື້ແລ້ວ ຈະມາຢູ່ນີ້. ໝາຍໜຶ່ງ ຫຼື ຫຼາຍລາຍການ (ຂ້າມແຜນໄດ້) ແລ້ວລວມເປັນບິນດຽວ. ບິນຈະໄປຫາ CFO.")}</Lede>
      <DataState loading={b.isLoading} error={b.error}>
        <Table head={["", tr("Plan", "ແຜນ"), tr("Item", "ສິນຄ້າ"), tr("Qty", "ຈຳນວນ"), tr("Unit price", "ລາຄາ/ໜ່ວຍ"), tr("Total", "ລວມ"), tr("Bought", "ຊື້ເມື່ອ")]}>
          {items.length === 0 && <EmptyRow cols={7}>{tr("Nothing to bill — mark items purchased first.", "ບໍ່ມີຫຍັງຕ້ອງອອກບິນ — ໝາຍລາຍການວ່າຊື້ແລ້ວກ່ອນ.")}</EmptyRow>}
          {items.map((i) => (
            <tr key={i.id}>
              <td><input type="checkbox" className="fin-switch" checked={ticked.has(i.id)} onChange={(e) => { const n = new Set(ticked); if (e.target.checked) n.add(i.id); else n.delete(i.id); setTicked(n); }} /></td>
              <td className="mono">{i.plan_no}</td><td><b>{i.name}</b></td><td className="mono">{qty(i.qty)} {i.unit}</td><td className="mono">{lak(i.price)}</td><td className="mono">{lak(i.total)}</td>
              <td>{fmtDate(i.bought_at.slice(0, 10))}<div className="hint">{i.bought_by}</div></td>
            </tr>
          ))}
        </Table>
        {items.length > 0 && (
          <div className="modal-actions">
            <button type="button" className="submit-btn" disabled={!sel.length} onClick={() => setOpen(true)}>🧾 {tr(`Create bill from ${sel.length} selected — ${lak(total)}`, `ສ້າງບິນຈາກ ${sel.length} ລາຍການ — ${lak(total)}`)}</button>
          </div>
        )}
      </DataState>
      <Modal wide open={open} onClose={() => setOpen(false)} title={tr(`Create bill — ${sel.length} item(s)`, `ສ້າງບິນ — ${sel.length} ລາຍການ`)}>
        {open && (
          <CreateBillForm
            nextNo={b.data?.next_no ?? ""}
            total={total}
            summary={sel.map((i) => `${i.name} × ${qty(i.qty)}`).join(", ")}
            defaultSupplier=""
            onSubmit={(x) => create.mutateAsync({ ...x, plan_item_ids: sel.map((i) => i.id), receipt_ids: [] })}
            onDone={() => { setOpen(false); setTicked(new Set()); }}
          />
        )}
      </Modal>
    </div>
  );
}
