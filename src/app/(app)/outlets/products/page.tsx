"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, fmtTime, lak, today } from "@/lib/format";
import { newBarcode, useAddCategory, useCategories, useMgrHistory, useMgrOutlets, useProducts, useSaveProduct, type Product, type ProductInput } from "@/features/outlets/api";
import { ean13Svg, printLabels } from "@/features/outlets/barcode";
import { Tabs } from "@/features/finance/components";

type Tab = "list" | "add" | "labels" | "hist";
const stationLabel = (s: string) => ({ Hot: tr("Hot kitchen", "ຄົວຮ້ອນ"), Cold: tr("Cold kitchen", "ຄົວເຢັນ"), Bar: tr("Bar", "ບາ"), None: tr("No kitchen (retail)", "ບໍ່ຜ່ານຄົວ (ຂາຍຍ່ອຍ)") })[s] ?? s;

/** v249 Product creation: add what the tills sell (souvenirs, clothing…), give it a barcode, print labels, edit the catalog. */
export default function ProductsPage() {
  const [tab, setTab] = useState<Tab>("list");
  return (
    <div className="subview">
      <Lede>{tr("Add products the tills sell — including things sold without a barcode (clothing, souvenirs…). Give them a barcode and print labels. “Keep stock of it” links the product to Inventory, so every sale takes it off the outlet's stock.", "ເພີ່ມສິນຄ້າທີ່ເຄື່ອງຂາຍຂາຍ — ລວມທັງສິນຄ້າທີ່ບໍ່ມີບາໂຄດ (ເຄື່ອງນຸ່ງ, ຂອງທີ່ລະນຶກ…). ສ້າງບາໂຄດ ແລະ ພິມສະຕິກເກີ. “ນັບສະຕັອກ” ຈະຜູກສິນຄ້າເຂົ້າກັບສາງ ເພື່ອໃຫ້ທຸກການຂາຍຕັດສະຕັອກຂອງຈຸດຂາຍ.")}</Lede>
      <Tabs<Tab> value={tab} onChange={setTab} items={[["list", tr("Product editing", "ແກ້ໄຂສິນຄ້າ")], ["add", tr("Add product", "ເພີ່ມສິນຄ້າ")], ["labels", tr("Barcode labels", "ພິມບາໂຄດ")], ["hist", tr("History", "ປະຫວັດ")]]} />
      {tab === "list" && <List />}
      {tab === "add" && <ProductForm onSaved={() => setTab("list")} />}
      {tab === "labels" && <Labels />}
      {tab === "hist" && <History />}
    </div>
  );
}

function List() {
  const [q, setQ] = useState("");
  const list = useProducts(q.trim());
  const [editing, setEditing] = useState<Product | null>(null);
  return (
    <>
      <div className="land-row"><Field label={tr("Search (name or barcode)", "ຊອກຫາ (ຊື່ ຫຼື ບາໂຄດ)")} grow={2}><input value={q} onChange={(e) => setQ(e.target.value)} /></Field></div>
      <DataState loading={list.isLoading} error={list.error}>
        <Table head={[tr("Product", "ສິນຄ້າ"), tr("Category", "ໝວດ"), tr("Barcode", "ບາໂຄດ"), tr("Cost", "ຕົ້ນທຶນ"), tr("Price", "ລາຄາ"), tr("Margin", "ກຳໄລ"), tr("Sold at", "ຂາຍຢູ່"), tr("Stock", "ສະຕັອກ"), ""]}>
          {(list.data ?? []).length === 0 && <EmptyRow cols={9}>{tr("No products.", "ບໍ່ມີສິນຄ້າ.")}</EmptyRow>}
          {(list.data ?? []).map((p) => (
            <tr key={p.id} style={!p.available ? { opacity: 0.55 } : undefined}>
              <td><b>{p.name}</b>{p.name_lo && <div className="hint">{p.name_lo}</div>}</td>
              <td>{p.category}<div className="hint">{stationLabel(p.station)}</div></td>
              <td className="mono">{p.barcode || "—"}</td>
              <td className="mono">{lak(p.cost)}</td>
              <td className="mono">{lak(p.price)}{p.includes_service_charge && <div className="hint">{tr("incl. service charge", "ລວມຄ່າບໍລິການ")}</div>}</td>
              <td className="mono">{p.price ? `${Math.round(((p.price - p.cost) / p.price) * 100)}%` : "—"}</td>
              <td>{p.outlet || tr("All outlets", "ທຸກຈຸດ")}</td>
              <td className="mono">{p.item_id ? p.on_hand : <span className="c-soft">—</span>}</td>
              <td style={{ textAlign: "right" }}><button type="button" className="mini-btn" onClick={() => setEditing(p)}>{tr("Edit", "ແກ້ໄຂ")}</button></td>
            </tr>
          ))}
        </Table>
      </DataState>
      <Modal wide open={!!editing} onClose={() => setEditing(null)} title={editing ? editing.name : ""}>
        {editing && <ProductForm key={editing.id} p={editing} onSaved={() => setEditing(null)} />}
      </Modal>
    </>
  );
}

function ProductForm({ p, onSaved }: { p?: Product; onSaved: () => void }) {
  const dlg = useDialogs();
  const save = useSaveProduct();
  const cats = useCategories();
  const outlets = useMgrOutlets();
  const addCat = useAddCategory();
  const [v, setV] = useState<ProductInput>({
    name: p?.name ?? "", name_lo: p?.name_lo ?? "", category_id: p?.category_id ?? 0, price: p?.price ?? 0, cost: p?.cost ?? 0,
    station: p?.station ?? "None", outlet_id: p?.outlet_id ?? null, barcode: p?.barcode ?? "", available: p?.available ?? true,
    includes_service_charge: p?.includes_service_charge ?? false, keep_stock: !!p?.item_id, unit: "piece", receive: null,
  });
  const [recvOutlet, setRecvOutlet] = useState("");
  const [recvQty, setRecvQty] = useState("");
  const [recvExp, setRecvExp] = useState("");
  const [print, setPrint] = useState(!p);
  const cat = v.category_id || cats.data?.[0]?.id || 0;
  const svg = v.barcode ? ean13Svg(v.barcode) : null;
  async function gen() {
    try {
      const r = await newBarcode();
      setV({ ...v, barcode: r.barcode });
    } catch (e) {
      dlg.error(tr("Could not make a barcode", "ສ້າງບາໂຄດບໍ່ໄດ້"), e);
    }
  }
  async function newCategory() {
    const name = window.prompt(tr("New category name", "ຊື່ໝວດໃໝ່"));
    if (!name) return;
    try {
      const r = await addCat.mutateAsync({ name, name_lo: "" });
      setV({ ...v, category_id: r.id });
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  async function submit() {
    try {
      const body: ProductInput = { ...v, category_id: cat, receive: v.keep_stock && recvOutlet && Number(recvQty) > 0 ? { outlet_id: recvOutlet, qty: Number(recvQty), expiry_date: recvExp } : null };
      await save.mutateAsync({ id: p?.id, ...body });
      if (print && v.barcode) printLabels([{ name: v.name, barcode: v.barcode, price: lak(v.price), copies: Math.max(1, Number(recvQty) || 1) }]);
      dlg.success(p ? tr("Saved — updated everywhere", "ບັນທຶກແລ້ວ — ອັບເດດທຸກບ່ອນ") : tr("Product added", "ເພີ່ມສິນຄ້າແລ້ວ"), tr("The tills get it at their next sync.", "ເຄື່ອງຂາຍໄດ້ຮັບ ຕອນ sync ເທື່ອຕໍ່ໄປ."));
      onSaved();
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className={p ? "modal-form" : "card"}>
      <div className="land-row">
        <Field label={tr("Name", "ຊື່")} grow={2}><input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
        <Field label={tr("Lao name", "ຊື່ລາວ")} grow={2}><input value={v.name_lo} onChange={(e) => setV({ ...v, name_lo: e.target.value })} /></Field>
      </div>
      <div className="land-row" style={{ alignItems: "flex-end" }}>
        <Field label={tr("Category", "ໝວດ")}>
          <select value={cat} onChange={(e) => setV({ ...v, category_id: Number(e.target.value) })}>{(cats.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </Field>
        <button type="button" className="mini-btn" style={{ marginBottom: 12 }} onClick={newCategory}>+ {tr("Category", "ໝວດ")}</button>
        <Field label={tr("Goes to", "ສົ່ງໄປ")}>
          <select value={v.station} onChange={(e) => setV({ ...v, station: e.target.value })}>{["None", "Hot", "Cold", "Bar"].map((s) => <option key={s} value={s}>{stationLabel(s)}</option>)}</select>
        </Field>
        <Field label={tr("Sold at", "ຂາຍຢູ່")}>
          <select value={v.outlet_id ?? ""} onChange={(e) => setV({ ...v, outlet_id: e.target.value || null })}>
            <option value="">{tr("All outlets", "ທຸກຈຸດ")}</option>
            {(outlets.data ?? []).map((o) => <option key={o.id} value={o.id}>{o.name} · {o.property}</option>)}
          </select>
        </Field>
      </div>
      <div className="land-row">
        <Field label={tr("Buying cost (₭)", "ຕົ້ນທຶນຊື້ (₭)")}><input type="number" min={0} value={v.cost || ""} onChange={(e) => setV({ ...v, cost: Number(e.target.value) })} /></Field>
        <Field label={tr("Selling price (₭)", "ລາຄາຂາຍ (₭)")} hint={v.price > 0 ? tr(`Margin ${Math.round(((v.price - v.cost) / v.price) * 100)}%`, `ກຳໄລ ${Math.round(((v.price - v.cost) / v.price) * 100)}%`) : undefined}><input type="number" min={0} value={v.price || ""} onChange={(e) => setV({ ...v, price: Number(e.target.value) })} /></Field>
        <label className="fin-check" style={{ alignSelf: "center" }}><input type="checkbox" checked={v.includes_service_charge} onChange={(e) => setV({ ...v, includes_service_charge: e.target.checked })} /> {tr("Price includes service charge", "ລາຄາລວມຄ່າບໍລິການ")}</label>
        <label className="fin-check" style={{ alignSelf: "center" }}><input type="checkbox" checked={v.available} onChange={(e) => setV({ ...v, available: e.target.checked })} /> {tr("On sale", "ເປີດຂາຍ")}</label>
      </div>
      <div className="land-row" style={{ alignItems: "flex-end" }}>
        <Field label={tr("Barcode", "ບາໂຄດ")} grow={2}><input className="mono" value={v.barcode} onChange={(e) => setV({ ...v, barcode: e.target.value.trim() })} placeholder={tr("Scan it, or generate one", "ສະແກນ ຫຼື ສ້າງໃໝ່")} /></Field>
        <button type="button" className="mini-btn" style={{ marginBottom: 12 }} onClick={gen}>🔄 {tr("Generate", "ສ້າງບາໂຄດ")}</button>
        {v.barcode && <label className="fin-check" style={{ marginBottom: 12 }}><input type="checkbox" checked={print} onChange={(e) => setPrint(e.target.checked)} /> {tr("Print labels when saved", "ພິມສະຕິກເກີຕອນບັນທຶກ")}</label>}
      </div>
      {svg && <div className="barcode-preview" dangerouslySetInnerHTML={{ __html: svg }} />}
      <h3 className="fin-section-t">{tr("Stock", "ສະຕັອກ")}</h3>
      <label className="fin-check"><input type="checkbox" checked={v.keep_stock} disabled={!!p?.item_id} onChange={(e) => setV({ ...v, keep_stock: e.target.checked })} /> {tr("Keep stock of it — every sale takes it off the outlet's stock", "ນັບສະຕັອກ — ທຸກການຂາຍ ຕັດສະຕັອກຂອງຈຸດຂາຍ")}</label>
      {v.keep_stock && (
        <div className="land-row">
          {!p?.item_id && <Field label={tr("Unit", "ຫົວໜ່ວຍ")}><input value={v.unit} onChange={(e) => setV({ ...v, unit: e.target.value })} /></Field>}
          <Field label={tr("Receive now into (optional)", "ຮັບເຂົ້າດຽວນີ້ (ບໍ່ບັງຄັບ)")} grow={2}>
            <select value={recvOutlet} onChange={(e) => setRecvOutlet(e.target.value)}>
              <option value="">{tr("— nothing to receive —", "— ບໍ່ຮັບ —")}</option>
              {(outlets.data ?? []).map((o) => <option key={o.id} value={o.id}>{o.name} · {o.property}</option>)}
            </select>
          </Field>
          <Field label={tr("Quantity", "ຈຳນວນ")}><input type="number" min={0} value={recvQty} onChange={(e) => setRecvQty(e.target.value)} /></Field>
          <Field label={tr("Expiry (optional)", "ໝົດອາຍຸ (ບໍ່ບັງຄັບ)")}><input type="date" value={recvExp} min={today()} onChange={(e) => setRecvExp(e.target.value)} /></Field>
        </div>
      )}
      <div className="modal-actions">
        <button type="button" className="submit-btn" disabled={!v.name.trim() || !(v.price >= 0) || !cat || save.isPending} onClick={submit}>{p ? tr("Save changes", "ບັນທຶກການແກ້ໄຂ") : tr("Add product", "ເພີ່ມສິນຄ້າ")}</button>
      </div>
    </div>
  );
}

function Labels() {
  const [q, setQ] = useState("");
  const list = useProducts(q.trim());
  const [copies, setCopies] = useState<Record<string, number>>({});
  const chosen = (list.data ?? []).filter((p) => p.barcode && (copies[p.id] ?? 0) > 0);
  return (
    <>
      <p className="hint">{tr("Pick how many labels of each product to print. Products without a barcode get one under Product editing → Generate.", "ເລືອກຈຳນວນສະຕິກເກີຂອງແຕ່ລະສິນຄ້າ. ສິນຄ້າທີ່ບໍ່ມີບາໂຄດ ສ້າງໄດ້ຢູ່ ແກ້ໄຂສິນຄ້າ → ສ້າງບາໂຄດ.")}</p>
      <div className="land-row"><Field label={tr("Search", "ຊອກຫາ")} grow={2}><input value={q} onChange={(e) => setQ(e.target.value)} /></Field>
        <div className="fin-actions"><button type="button" className="submit-btn" disabled={!chosen.length} onClick={() => printLabels(chosen.map((p) => ({ name: p.name, barcode: p.barcode, price: lak(p.price), copies: copies[p.id] })))}>🖨 {tr(`Print ${chosen.reduce((s, p) => s + copies[p.id], 0)} label(s)`, `ພິມ ${chosen.reduce((s, p) => s + copies[p.id], 0)} ສະຕິກເກີ`)}</button></div>
      </div>
      <DataState loading={list.isLoading} error={list.error}>
        <Table head={[tr("Product", "ສິນຄ້າ"), tr("Barcode", "ບາໂຄດ"), tr("Price", "ລາຄາ"), tr("Labels", "ຈຳນວນ")]}>
          {(list.data ?? []).filter((p) => p.barcode).map((p) => (
            <tr key={p.id}><td><b>{p.name}</b></td><td className="mono">{p.barcode}</td><td className="mono">{lak(p.price)}</td>
              <td><input type="number" min={0} className="fin-num" value={copies[p.id] ?? 0} onChange={(e) => setCopies({ ...copies, [p.id]: Math.max(0, Number(e.target.value) || 0) })} /></td></tr>
          ))}
        </Table>
      </DataState>
    </>
  );
}

function History() {
  const h = useMgrHistory();
  return (
    <DataState loading={h.isLoading} error={h.error}>
      <Table head={[tr("When", "ເວລາ"), tr("What", "ລາຍການ"), tr("Before", "ກ່ອນ"), tr("After", "ຫຼັງ"), tr("By", "ໂດຍ")]}>
        {(h.data ?? []).length === 0 && <EmptyRow cols={5}>{tr("Nothing yet.", "ຍັງບໍ່ມີ.")}</EmptyRow>}
        {(h.data ?? []).map((r) => (
          <tr key={r.id}><td style={{ whiteSpace: "nowrap" }}>{fmtDate(r.at.slice(0, 10))} <span className="c-soft">{fmtTime(r.at)}</span></td><td>{r.action}</td><td className="c-soft">{r.before || "—"}</td><td>{r.after}</td><td>{r.by}</td></tr>
        ))}
      </Table>
    </DataState>
  );
}
