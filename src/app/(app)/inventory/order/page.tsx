"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak, today } from "@/lib/format";
import { useCreateOrder, useOrderStatus, useOrders, useRemoveSupplierProduct, useSaveSupplierProduct, useSupplierProducts } from "@/features/inventory/api";
import { qty } from "@/features/inventory/components";
import { Tabs } from "@/features/finance/components";

type Tab = "order" | "hist" | "catalog";
type CartLine = { name: string; unit: string; qty: number; price: number };

/** v249 Order from suppliers: order straight from a supplier's catalog — or ask for a customised item. */
export default function OrderPage() {
  const [tab, setTab] = useState<Tab>("order");
  return (
    <div className="subview">
      <Lede>{tr("Order straight from a supplier's catalog — prepared food from the central kitchen, hotel supplies, or any registered vendor. For something not in a catalog, send a custom request; the supplier replies with a price.", "ສັ່ງຈາກລາຍການຂອງຜູ້ສະໜອງໂດຍກົງ — ອາຫານຈາກຄົວກາງ, ອຸປະກອນໂຮງແຮມ ຫຼື ຜູ້ສະໜອງອື່ນ. ສິນຄ້າທີ່ບໍ່ມີໃນລາຍການ ສົ່ງຄຳຂໍພິເສດໄດ້; ຜູ້ສະໜອງຈະແຈ້ງລາຄາ.")}</Lede>
      <Tabs<Tab> value={tab} onChange={setTab} items={[["order", tr("Order", "ສັ່ງ")], ["hist", tr("Order history", "ປະຫວັດການສັ່ງ")], ["catalog", tr("Supplier catalogs", "ລາຍການຜູ້ສະໜອງ")]]} />
      {tab === "order" && <Order onSent={() => setTab("hist")} />}
      {tab === "hist" && <History />}
      {tab === "catalog" && <Catalog />}
    </div>
  );
}

function Order({ onSent }: { onSent: () => void }) {
  const products = useSupplierProducts();
  const create = useCreateOrder();
  const dlg = useDialogs();
  const suppliers = [...new Set((products.data ?? []).map((p) => p.supplier))];
  const [sup, setSup] = useState("");
  const cur = sup || suppliers[0] || "";
  const [cart, setCart] = useState<Record<string, CartLine[]>>({});
  const [custom, setCustom] = useState(false);
  const lines = cart[cur] ?? [];
  const total = lines.reduce((s, l) => s + l.qty * l.price, 0);
  function add(name: string, unit: string, price: number) {
    const l = lines.find((x) => x.name === name);
    setCart({ ...cart, [cur]: l ? lines.map((x) => (x === l ? { ...x, qty: x.qty + 1 } : x)) : [...lines, { name, unit, qty: 1, price }] });
  }
  async function send() {
    try {
      const res = await create.mutateAsync({ supplier: cur, items: lines, custom: false, needed_on: "", note: "" });
      setCart({ ...cart, [cur]: [] });
      dlg.success(tr(`Order ${res.no} sent`, `ສົ່ງການສັ່ງ ${res.no} ແລ້ວ`), `${cur} · ${lak(res.total)}`);
      onSent();
    } catch (e) {
      dlg.error(tr("Could not send", "ສົ່ງບໍ່ໄດ້"), e);
    }
  }
  return (
    <DataState loading={products.isLoading} error={products.error}>
      {suppliers.length === 0 ? (
        <p className="empty">{tr("No supplier catalog yet — add products under “Supplier catalogs”, or send a custom request.", "ຍັງບໍ່ມີລາຍການຜູ້ສະໜອງ — ເພີ່ມຢູ່ “ລາຍການຜູ້ສະໜອງ” ຫຼື ສົ່ງຄຳຂໍພິເສດ.")}</p>
      ) : (
        <div className="land-row"><Field label={tr("Supplier", "ຜູ້ສະໜອງ")} grow={2}><select value={cur} onChange={(e) => setSup(e.target.value)}>{suppliers.map((s) => <option key={s} value={s}>{s}</option>)}</select></Field></div>
      )}
      <div className="land-row" style={{ justifyContent: "flex-end" }}><button type="button" className="mini-btn" onClick={() => setCustom(true)}>+ {tr("Request a customised item", "ຂໍສິນຄ້າພິເສດ")}</button></div>
      {cur && (
        <div className="dash-grid">
          <div className="order-grid">
            {(products.data ?? []).filter((p) => p.supplier === cur).map((p) => (
              <button key={p.id} type="button" className="card order-tile" onClick={() => add(p.name, p.unit, p.price)}>
                <b>{p.name}</b><span className="c-soft">{p.unit}</span><span className="mono">{lak(p.price)}</span>
              </button>
            ))}
          </div>
          <div className="card">
            <h3 className="dash-h">{tr("Your order", "ການສັ່ງຂອງເຈົ້າ")} <span>{cur}</span></h3>
            {lines.length === 0 && <p className="empty">{tr("Tap a product to add it.", "ກົດສິນຄ້າເພື່ອເພີ່ມ.")}</p>}
            <div className="fin-ticks">
              {lines.map((l) => (
                <label key={l.name}>
                  <span />
                  <span>{l.name}<span className="hint">{lak(l.price)} / {l.unit}</span></span>
                  <input type="number" min={0} className="fin-num" value={l.qty} onChange={(e) => setCart({ ...cart, [cur]: lines.map((x) => (x === l ? { ...x, qty: Number(e.target.value) } : x)).filter((x) => x.qty > 0) })} />
                </label>
              ))}
            </div>
            {lines.length > 0 && <p className="fin-receipt-sum"><span className="strong">{tr("Total", "ລວມ")}</span><b className="mono strong">{lak(total)}</b></p>}
            <div className="modal-actions"><button type="button" className="submit-btn" disabled={!lines.length || create.isPending} onClick={send}>{tr("Send order", "ສົ່ງການສັ່ງ")}</button></div>
          </div>
        </div>
      )}
      <Modal wide open={custom} onClose={() => setCustom(false)} title={tr("Request a customised item", "ຂໍສິນຄ້າພິເສດ")}>
        {custom && <CustomForm suppliers={suppliers} initial={cur} onDone={() => { setCustom(false); onSent(); }} />}
      </Modal>
    </DataState>
  );
}

function CustomForm({ suppliers, initial, onDone }: { suppliers: string[]; initial: string; onDone: () => void }) {
  const create = useCreateOrder();
  const dlg = useDialogs();
  const [v, setV] = useState({ supplier: initial, name: "", qty: "1", unit: "piece", needed: today(), note: "" });
  async function save() {
    try {
      const res = await create.mutateAsync({ supplier: v.supplier, items: [{ name: v.name, unit: v.unit, qty: Number(v.qty) || 1, price: 0 }], custom: true, needed_on: v.needed, note: v.note });
      dlg.success(tr(`Request ${res.no} sent`, `ສົ່ງຄຳຂໍ ${res.no} ແລ້ວ`), tr("The supplier replies with a price.", "ຜູ້ສະໜອງຈະແຈ້ງລາຄາ."));
      onDone();
    } catch (e) {
      dlg.error(tr("Could not send", "ສົ່ງບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <div className="land-row">
        <Field label={tr("Supplier", "ຜູ້ສະໜອງ")} grow={2}><input list="ord-sup" value={v.supplier} onChange={(e) => setV({ ...v, supplier: e.target.value })} /><datalist id="ord-sup">{suppliers.map((s) => <option key={s} value={s} />)}</datalist></Field>
        <Field label={tr("Needed by", "ຕ້ອງການພາຍໃນ")}><input type="date" value={v.needed} onChange={(e) => setV({ ...v, needed: e.target.value })} /></Field>
      </div>
      <div className="land-row">
        <Field label={tr("What exactly", "ສິນຄ້າຫຍັງ")} grow={2}><input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder={tr("e.g. Birthday cake, 2 kg, chocolate", "ເຊັ່ນ ເຄັກວັນເກີດ 2 ກິໂລ ຊັອກໂກແລັດ")} /></Field>
        <Field label={tr("Qty", "ຈຳນວນ")}><input type="number" min={1} value={v.qty} onChange={(e) => setV({ ...v, qty: e.target.value })} /></Field>
        <Field label={tr("Unit", "ຫົວໜ່ວຍ")}><input value={v.unit} onChange={(e) => setV({ ...v, unit: e.target.value })} /></Field>
      </div>
      <Field label={tr("Details", "ລາຍລະອຽດ")}><input value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} /></Field>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
        <button type="button" className="submit-btn" disabled={!v.supplier.trim() || !v.name.trim() || create.isPending} onClick={save}>{tr("Send request", "ສົ່ງຄຳຂໍ")}</button>
      </div>
    </div>
  );
}

function History() {
  const o = useOrders();
  const st = useOrderStatus();
  return (
    <DataState loading={o.isLoading} error={o.error}>
      <Table head={[tr("Date", "ວັນທີ"), tr("Order", "ເລກທີ"), tr("Supplier", "ຜູ້ສະໜອງ"), tr("Items", "ລາຍການ"), tr("Total", "ລວມ"), tr("Status", "ສະຖານະ"), ""]}>
        {(o.data ?? []).length === 0 && <EmptyRow cols={7}>{tr("No orders yet.", "ຍັງບໍ່ມີການສັ່ງ.")}</EmptyRow>}
        {(o.data ?? []).map((x) => (
          <tr key={x.id}>
            <td>{fmtDate(x.at.slice(0, 10))}</td>
            <td className="mono">{x.no}</td>
            <td>{x.supplier}</td>
            <td className="hint">{x.items.map((i) => `${i.name} × ${qty(i.qty)}`).join(", ")}{x.needed_on && ` · ${tr("needed", "ຕ້ອງການ")} ${fmtDate(x.needed_on)}`}{x.note && ` — ${x.note}`}</td>
            <td className="mono">{x.custom ? tr("price to come", "ລໍຖ້າລາຄາ") : lak(x.total)}</td>
            <td>{x.status === "delivered" ? <span className="tag-ok">{tr("Delivered", "ສົ່ງແລ້ວ")}</span> : x.status === "cancelled" ? <span className="tag-muted">{tr("Cancelled", "ຍົກເລີກ")}</span> : <span className="tag-pending">{tr("Sent", "ສົ່ງແລ້ວ")}</span>}</td>
            <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
              {x.status === "sent" && (
                <>
                  <button type="button" className="mini-btn" onClick={() => st.mutate({ id: x.id, status: "delivered" })}>{tr("Delivered", "ມາຮອດແລ້ວ")}</button>
                  <button type="button" className="mini-btn flag" onClick={() => st.mutate({ id: x.id, status: "cancelled" })}>{tr("Cancel", "ຍົກເລີກ")}</button>
                </>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </DataState>
  );
}

function Catalog() {
  const products = useSupplierProducts();
  const save = useSaveSupplierProduct();
  const remove = useRemoveSupplierProduct();
  const dlg = useDialogs();
  const [v, setV] = useState({ supplier: "", name: "", unit: "piece", price: "" });
  const suppliers = [...new Set((products.data ?? []).map((p) => p.supplier))];
  async function add() {
    try {
      await save.mutateAsync({ supplier: v.supplier, name: v.name, unit: v.unit, price: Number(v.price) || 0 });
      setV({ ...v, name: "", price: "" });
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <>
      <div className="card">
        <div className="land-row" style={{ alignItems: "flex-end" }}>
          <Field label={tr("Supplier", "ຜູ້ສະໜອງ")} grow={2}><input list="cat-sup" value={v.supplier} onChange={(e) => setV({ ...v, supplier: e.target.value })} /><datalist id="cat-sup">{suppliers.map((s) => <option key={s} value={s} />)}</datalist></Field>
          <Field label={tr("Product", "ສິນຄ້າ")} grow={2}><input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
          <Field label={tr("Unit", "ຫົວໜ່ວຍ")}><input value={v.unit} onChange={(e) => setV({ ...v, unit: e.target.value })} /></Field>
          <Field label={tr("Price (₭)", "ລາຄາ (₭)")}><input type="number" min={0} value={v.price} onChange={(e) => setV({ ...v, price: e.target.value })} /></Field>
          <button type="button" className="add-line-btn" style={{ marginBottom: 12 }} disabled={!v.supplier.trim() || !v.name.trim() || save.isPending} onClick={add}>+ {tr("Add", "ເພີ່ມ")}</button>
        </div>
      </div>
      <DataState loading={products.isLoading} error={products.error}>
        <Table head={[tr("Supplier", "ຜູ້ສະໜອງ"), tr("Product", "ສິນຄ້າ"), tr("Unit", "ຫົວໜ່ວຍ"), tr("Price", "ລາຄາ"), ""]}>
          {(products.data ?? []).length === 0 && <EmptyRow cols={5}>{tr("No products yet.", "ຍັງບໍ່ມີສິນຄ້າ.")}</EmptyRow>}
          {(products.data ?? []).map((p) => (
            <tr key={p.id}><td>{p.supplier}</td><td><b>{p.name}</b></td><td>{p.unit}</td><td className="mono">{lak(p.price)}</td>
              <td style={{ textAlign: "right" }}><button type="button" className="mini-btn flag" onClick={() => remove.mutate(p.id)}>✕</button></td></tr>
          ))}
        </Table>
      </DataState>
    </>
  );
}
