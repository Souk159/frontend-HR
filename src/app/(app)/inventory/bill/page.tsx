"use client";

import { useState } from "react";
import { DataState, EmptyRow, Lede, Modal, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { useBillable, useCreateBill } from "@/features/inventory/api";
import { CreateBillForm } from "@/features/inventory/purchasing";

/** v249 Create bill: deliveries received without a procurement plan still need a bill for the CFO. */
export default function InventoryBillPage() {
  const b = useBillable();
  const create = useCreateBill();
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);
  const recs = b.data?.receipts ?? [];
  const sel = recs.filter((r) => ticked.has(r.id));
  const total = sel.reduce((s, r) => s + r.total, 0);
  return (
    <div className="subview">
      <Lede>{tr("Deliveries received without a procurement plan still need a bill. Tick one or more — even from different dates or suppliers — and combine them into one bill. Cash / debit if it was paid now, credit if the supplier is owed. It goes to the CFO.", "ການຮັບສິນຄ້າທີ່ບໍ່ມີແຜນຈັດຊື້ ຍັງຕ້ອງມີບິນ. ໝາຍໜຶ່ງ ຫຼື ຫຼາຍລາຍການ ແລ້ວລວມເປັນບິນດຽວ. ເງິນສົດ/ໂອນ ຖ້າຈ່າຍແລ້ວ, ສິນເຊື່ອ ຖ້າຕິດໜີ້. ບິນຈະໄປຫາ CFO.")}</Lede>
      <DataState loading={b.isLoading} error={b.error}>
        <Table head={["", tr("Date", "ວັນທີ"), tr("No.", "ເລກທີ"), tr("Supplier", "ຜູ້ສະໜອງ"), tr("Into", "ເຂົ້າ"), tr("Items", "ລາຍການ"), tr("Total", "ລວມ")]}>
          {recs.length === 0 && <EmptyRow cols={7}>{tr("Nothing to bill — every delivery has a bill.", "ບໍ່ມີຫຍັງຕ້ອງອອກບິນ — ທຸກການຮັບມີບິນແລ້ວ.")}</EmptyRow>}
          {recs.map((r) => (
            <tr key={r.id}>
              <td><input type="checkbox" className="fin-switch" checked={ticked.has(r.id)} onChange={(e) => { const n = new Set(ticked); if (e.target.checked) n.add(r.id); else n.delete(r.id); setTicked(n); }} /></td>
              <td>{fmtDate(r.date)}</td><td className="mono">{r.no}</td><td>{r.supplier || "—"}</td><td>{r.outlet}</td><td className="hint">{r.items}</td><td className="mono">{lak(r.total)}</td>
            </tr>
          ))}
        </Table>
        {recs.length > 0 && (
          <div className="modal-actions">
            <button type="button" className="submit-btn" disabled={!sel.length} onClick={() => setOpen(true)}>🧾 {tr(`Create bill from ${sel.length} selected — ${lak(total)}`, `ສ້າງບິນຈາກ ${sel.length} ລາຍການ — ${lak(total)}`)}</button>
          </div>
        )}
      </DataState>
      <Modal wide open={open} onClose={() => setOpen(false)} title={tr(`Create bill — ${sel.length} deliveries`, `ສ້າງບິນ — ${sel.length} ການຮັບ`)}>
        {open && (
          <CreateBillForm
            nextNo={b.data?.next_no ?? ""}
            total={total}
            summary={sel.map((r) => r.no).join(", ")}
            defaultSupplier={[...new Set(sel.map((r) => r.supplier).filter(Boolean))].join(", ")}
            onSubmit={(x) => create.mutateAsync({ ...x, plan_item_ids: [], receipt_ids: sel.map((r) => r.id) })}
            onDone={() => { setOpen(false); setTicked(new Set()); }}
          />
        )}
      </Modal>
    </div>
  );
}
