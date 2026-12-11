"use client";

import { useState } from "react";
import { EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak, today } from "@/lib/format";
import { useCreateReceipt, useReceipts, type InvItem, type ItemInput, type ReceiveLine } from "@/features/inventory/api";
import { ItemFields, ItemPicker, OutletSelect, StoreBanner, qty } from "@/features/inventory/components";

type Line = ReceiveLine & { label: string; unit: string; isNew: boolean };

/** v249 Receive goods: a delivery arrived — into the central store or straight into an outlet. */
export default function ReceivePage() {
  const dlg = useDialogs();
  const save = useCreateReceipt();
  const recent = useReceipts();
  const [no, setNo] = useState("");
  const [supplier, setSupplier] = useState("");
  const [outlet, setOutlet] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const [picked, setPicked] = useState<InvItem | null>(null);
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [cost, setCost] = useState("");
  const [exp, setExp] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [newItem, setNewItem] = useState<ItemInput | null>(null);
  const [pickerKey, setPickerKey] = useState(0);
  const suppliers = [...new Set((recent.data ?? []).map((r) => r.supplier).filter(Boolean))];
  const total = lines.reduce((s, l) => s + l.qty * l.unit_cost, 0);

  function add(item: InvItem | null, ni: ItemInput | null) {
    const n = Number(q);
    if (!(n > 0)) return;
    const c = Number(cost) || (item?.last_cost ?? 0);
    setLines([...lines, { item_id: item?.id, new_item: ni ?? undefined, qty: n, unit_cost: c, expiry_date: exp, label: item?.name ?? ni!.name, unit: item?.unit ?? ni!.unit, isNew: !item }]);
    setPicked(null);
    setTyped("");
    setQ("");
    setCost("");
    setExp("");
    setNewItem(null);
    setPickerKey((k) => k + 1);
  }

  async function submit() {
    try {
      const res = await save.mutateAsync({ no, supplier, outlet_id: outlet, date, note, lines: lines.map(({ item_id, new_item, qty, unit_cost, expiry_date }) => ({ item_id, new_item, qty, unit_cost, expiry_date })) });
      setLines([]);
      setNo("");
      setNote("");
      dlg.success(tr(`Received — ${res.no}`, `ຮັບແລ້ວ — ${res.no}`), tr(`${lak(res.total)} of goods added to ${res.outlet}.`, `ສິນຄ້າ ${lak(res.total)} ເຂົ້າ ${res.outlet} ແລ້ວ.`));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }

  return (
    <div className="subview">
      <StoreBanner />
      <Lede>{tr("A delivery arrived. Scan or type each item; anything not in the catalog yet can be added on the spot. Items with an expiry date are tracked on Expired & damaged.", "ມີສິນຄ້າມາສົ່ງ. ສະແກນ ຫຼື ພິມແຕ່ລະລາຍການ; ສິນຄ້າທີ່ຍັງບໍ່ມີໃນລາຍການ ເພີ່ມໄດ້ທັນທີ. ສິນຄ້າທີ່ມີວັນໝົດອາຍຸ ຈະຕິດຕາມຢູ່ໜ້າ ໝົດອາຍຸ ແລະ ເສຍຫາຍ.")}</Lede>
      <div className="dash-grid">
        <div className="card">
          <div className="land-row">
            <Field label={tr("Invoice / delivery no.", "ເລກໃບສົ່ງ / ໃບແຈ້ງໜີ້")} hint={tr("Blank = automatic", "ວ່າງ = ອອກໃຫ້ອັດຕະໂນມັດ")}><input className="mono" value={no} onChange={(e) => setNo(e.target.value)} /></Field>
            <Field label={tr("Supplier", "ຜູ້ສະໜອງ")} grow={2}>
              <input value={supplier} onChange={(e) => setSupplier(e.target.value)} list="inv-suppliers" />
              <datalist id="inv-suppliers">{suppliers.map((s) => <option key={s} value={s} />)}</datalist>
            </Field>
            <Field label={tr("Date", "ວັນທີ")}><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
          </div>
          <div className="land-row">
            <Field label={tr("Receive into", "ຮັບເຂົ້າ")} grow={2}><OutletSelect value={outlet} onChange={setOutlet} /></Field>
            <Field label={tr("Note", "ໝາຍເຫດ")} grow={2}><input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          </div>
          <h3 className="fin-section-t">{tr("Items", "ລາຍການ")}</h3>
          <div className="land-row" style={{ alignItems: "flex-end" }}>
            <Field label={tr("Item", "ສິນຄ້າ")} grow={2}>
              <ItemPicker key={pickerKey} onPick={(i, t) => { setPicked(i); setTyped(t); if (i && !cost) setCost(i.last_cost ? String(i.last_cost) : ""); }} />
            </Field>
            <Field label={tr("Qty", "ຈຳນວນ")} style={{ maxWidth: 100 }}><input type="number" min={0} value={q} onChange={(e) => setQ(e.target.value)} /></Field>
            <Field label={tr("Cost / unit (₭)", "ຕົ້ນທຶນ/ໜ່ວຍ (₭)")}><input type="number" min={0} value={cost} onChange={(e) => setCost(e.target.value)} /></Field>
            <Field label={tr("Expiry (optional)", "ໝົດອາຍຸ (ບໍ່ບັງຄັບ)")}><input type="date" value={exp} onChange={(e) => setExp(e.target.value)} /></Field>
            {picked || !typed ? (
              <button type="button" className="add-line-btn" style={{ marginBottom: 12 }} disabled={!picked || !(Number(q) > 0)} onClick={() => add(picked, null)}>+ {tr("Add", "ເພີ່ມ")}</button>
            ) : (
              <button type="button" className="add-line-btn" style={{ marginBottom: 12 }} disabled={!(Number(q) > 0)} onClick={() => setNewItem({ name: typed.replace(/ · .*$/, ""), name_lo: "", unit: "piece", barcode: /^\d{4,}$/.test(typed) ? typed : "", category: "", kind: "goods", last_cost: Number(cost) || 0, default_min: 0 })}>
                + {tr("New item…", "ສິນຄ້າໃໝ່…")}
              </button>
            )}
          </div>
          {picked && <p className="hint" style={{ marginTop: -6 }}>{tr(`${picked.name} · ${qty(picked.on_hand)} ${picked.unit} on hand across all outlets · last cost ${lak(picked.last_cost)}`, `${picked.name} · ມີທັງໝົດ ${qty(picked.on_hand)} ${picked.unit} · ຕົ້ນທຶນລ່າສຸດ ${lak(picked.last_cost)}`)}</p>}
          <Table head={[tr("Item", "ສິນຄ້າ"), tr("Qty", "ຈຳນວນ"), tr("Cost / unit", "ຕົ້ນທຶນ/ໜ່ວຍ"), tr("Value", "ມູນຄ່າ"), tr("Expiry", "ໝົດອາຍຸ"), ""]}>
            {lines.length === 0 && <EmptyRow cols={6}>{tr("Add the first item above.", "ເພີ່ມລາຍການທຳອິດຂ້າງເທິງ.")}</EmptyRow>}
            {lines.map((l, i) => (
              <tr key={i}>
                <td><b>{l.label}</b>{l.isNew && <span className="tag-pending" style={{ marginLeft: 6 }}>{tr("new", "ໃໝ່")}</span>}</td>
                <td className="mono">{qty(l.qty)} {l.unit}</td>
                <td className="mono">{lak(l.unit_cost)}</td>
                <td className="mono">{lak(l.qty * l.unit_cost)}</td>
                <td>{l.expiry_date ? fmtDate(l.expiry_date) : "—"}</td>
                <td style={{ textAlign: "right" }}><button type="button" className="mini-btn flag" onClick={() => setLines(lines.filter((_, j) => j !== i))}>✕</button></td>
              </tr>
            ))}
            {lines.length > 0 && <tr className="fin-total-row"><td colSpan={3}>{tr("Total", "ລວມ")}</td><td className="mono">{lak(total)}</td><td colSpan={2} /></tr>}
          </Table>
          <div className="modal-actions">
            <button type="button" className="submit-btn" disabled={!outlet || !lines.length || save.isPending} onClick={submit}>{tr("Receive into stock", "ຮັບເຂົ້າສະຕັອກ")}</button>
          </div>
        </div>
        <div className="card">
          <h3 className="dash-h">{tr("Latest deliveries", "ການຮັບລ່າສຸດ")}</h3>
          {(recent.data ?? []).length === 0 && <p className="empty">{tr("Nothing received yet.", "ຍັງບໍ່ມີການຮັບ.")}</p>}
          <ul className="fin-latest">
            {(recent.data ?? []).slice(0, 6).map((r) => (
              <li key={r.id}>
                <span className="c-soft">{fmtDate(r.date)}</span>
                <div><b>{r.no} · {r.supplier || "—"}</b><span className="c-soft">{r.outlet} · {tr(`${r.lines.length} item(s)`, `${r.lines.length} ລາຍການ`)}</span></div>
                <span className="mono">{lak(r.total)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Modal wide open={!!newItem} onClose={() => setNewItem(null)} title={tr("New item in the catalog", "ສິນຄ້າໃໝ່ໃນລາຍການ")}>
        {newItem && (
          <div className="modal-form">
            <ItemFields v={newItem} set={setNewItem} />
            <div className="modal-actions">
              <button type="button" className="mini-btn" onClick={() => setNewItem(null)}>{tr("Cancel", "ຍົກເລີກ")}</button>
              <button type="button" className="submit-btn" disabled={!newItem.name.trim()} onClick={() => add(null, newItem)}>{tr("Add to this delivery", "ເພີ່ມເຂົ້າການຮັບນີ້")}</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
