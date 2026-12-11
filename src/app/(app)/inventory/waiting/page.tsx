"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak } from "@/lib/format";
import { useReceiveItem, useWaiting, type Waiting } from "@/features/inventory/api";
import { OutletSelect, qty } from "@/features/inventory/components";
import { purposeLabel } from "@/features/inventory/purchasing";

/** v249 Waiting to receive: items Purchasing bought for your plans — record what actually arrived. */
export default function WaitingPage() {
  const w = useWaiting();
  const [open, setOpen] = useState<Waiting | null>(null);
  return (
    <div className="subview">
      <Lede>{tr("Items Purchasing has bought for your plans. When they arrive, type what actually came and what it cost: normal stock goes into an outlet, assets go to the asset register, project items to the project's cost.", "ສິນຄ້າທີ່ຈັດຊື້ຊື້ໃຫ້ຕາມແຜນ. ເມື່ອມາຮອດ ພິມຈຳນວນ ແລະ ລາຄາຈິງ: ສິນຄ້າທົ່ວໄປເຂົ້າຈຸດ, ຊັບສິນເຂົ້າທະບຽນ, ຂອງໂຄງການເຂົ້າຕົ້ນທຶນໂຄງການ.")}</Lede>
      <DataState loading={w.isLoading} error={w.error}>
        <Table head={[tr("Item", "ສິນຄ້າ"), tr("Bought", "ຊື້ແລ້ວ"), tr("Value", "ມູນຄ່າ"), tr("Plan", "ແຜນ"), tr("For", "ສຳລັບ"), ""]}>
          {(w.data ?? []).length === 0 && <EmptyRow cols={6}>{tr("Nothing waiting to be received.", "ບໍ່ມີຫຍັງລໍຖ້າຮັບ.")}</EmptyRow>}
          {(w.data ?? []).map((x) => (
            <tr key={x.item.id}>
              <td><b>{x.item.name}</b><div className="hint">{tr(`by ${x.item.bought_by}`, `ໂດຍ ${x.item.bought_by}`)}</div></td>
              <td className="mono">{qty(x.item.bought_qty ?? 0)} {x.item.unit} × {lak(x.item.bought_price ?? 0)}</td>
              <td className="mono">{lak((x.item.bought_qty ?? 0) * (x.item.bought_price ?? 0))}</td>
              <td className="mono">{x.plan_no}</td>
              <td>{purposeLabel(x.purpose)}{x.project && <div className="hint">{x.project}</div>}</td>
              <td style={{ textAlign: "right" }}><button type="button" className="submit-btn" onClick={() => setOpen(x)}>{tr("Receive", "ຮັບເຂົ້າ")}</button></td>
            </tr>
          ))}
        </Table>
      </DataState>
      <Modal wide open={!!open} onClose={() => setOpen(null)} title={open ? tr(`Receive — ${open.item.name}`, `ຮັບເຂົ້າ — ${open.item.name}`) : ""}>
        {open && <ReceiveForm key={open.item.id} w={open} onDone={() => setOpen(null)} />}
      </Modal>
    </div>
  );
}

function ReceiveForm({ w, onDone }: { w: Waiting; onDone: () => void }) {
  const recv = useReceiveItem();
  const dlg = useDialogs();
  const [n, setN] = useState(String(w.item.bought_qty ?? w.item.qty));
  const [price, setPrice] = useState(String(w.item.bought_price ?? w.item.price));
  const [outlet, setOutlet] = useState(w.outlet_id ?? "");
  const [exp, setExp] = useState("");
  const [category, setCategory] = useState("");
  async function save() {
    try {
      const res = await recv.mutateAsync({ id: w.item.id, qty: Number(n), price: Number(price), outlet_id: outlet || undefined, expiry_date: exp, category });
      onDone();
      dlg.success(tr("Received", "ຮັບແລ້ວ"), w.purpose === "stock" ? tr(`${lak(res.value)} added to stock.`, `${lak(res.value)} ເຂົ້າສະຕັອກແລ້ວ.`) : w.purpose === "asset" ? tr("Registered as asset(s) — the Accountant can set the useful life.", "ລົງທະບຽນເປັນຊັບສິນແລ້ວ — ບັນຊີຕັ້ງອາຍຸການໃຊ້ໄດ້.") : tr("Logged against the project.", "ລົງຕົ້ນທຶນໂຄງການແລ້ວ."));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <p className="hint" style={{ marginTop: 0 }}>{tr(`Planned ${qty(w.item.qty)} ${w.item.unit} × ${lak(w.item.price)} · bought ${qty(w.item.bought_qty ?? 0)} × ${lak(w.item.bought_price ?? 0)}`, `ແຜນ ${qty(w.item.qty)} ${w.item.unit} × ${lak(w.item.price)} · ຊື້ ${qty(w.item.bought_qty ?? 0)} × ${lak(w.item.bought_price ?? 0)}`)}</p>
      <div className="land-row">
        <Field label={tr("Qty that arrived", "ຈຳນວນທີ່ມາຮອດ")}><input type="number" min={0} value={n} onChange={(e) => setN(e.target.value)} /></Field>
        <Field label={tr("Actual unit price (₭)", "ລາຄາຈິງ/ໜ່ວຍ (₭)")}><input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
      </div>
      {w.purpose !== "project" && (
        <div className="land-row">
          <Field label={w.purpose === "stock" ? tr("Receive into", "ຮັບເຂົ້າ") : tr("Outlet (optional)", "ຈຸດ (ບໍ່ບັງຄັບ)")} grow={2}><OutletSelect value={outlet} onChange={setOutlet} /></Field>
          {w.purpose === "stock" ? (
            <Field label={tr("Expiry (optional)", "ໝົດອາຍຸ (ບໍ່ບັງຄັບ)")}><input type="date" value={exp} onChange={(e) => setExp(e.target.value)} /></Field>
          ) : (
            <Field label={tr("Asset category", "ປະເພດຊັບສິນ")}><input value={category} onChange={(e) => setCategory(e.target.value)} /></Field>
          )}
        </div>
      )}
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
        <button type="button" className="submit-btn" disabled={!(Number(n) > 0) || (w.purpose === "stock" && !outlet) || recv.isPending} onClick={save}>{tr("Receive", "ຮັບເຂົ້າ")}</button>
      </div>
    </div>
  );
}
