"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, fmtTime, lak, thisMonth, today } from "@/lib/format";
import { useFinOutlets, useSaleDetail, useSales, type Sale, type SaleDetail } from "@/features/finance/api";
import { KpiCard, PropertySelect, downloadCSV, methodLabel } from "@/features/finance/components";

/** v249 Sell history: every bill closed at the tills; yellow = company credit not received yet. */
export default function SalesPage() {
  const [from, setFrom] = useState(`${thisMonth()}-01`);
  const [to, setTo] = useState(today());
  const [prop, setProp] = useState("");
  const [outlet, setOutlet] = useState("");
  const [method, setMethod] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Sale | null>(null);
  const outlets = useFinOutlets();
  const list = useSales({ from, to, property_id: prop || undefined, outlet_id: outlet || undefined, method: method || undefined, q: q.trim() || undefined });
  const rows = list.data ?? [];
  const sum = (f: (s: Sale) => number) => rows.reduce((a, s) => a + f(s), 0);

  return (
    <div className="subview">
      <Lede>{tr("Every bill closed at the tills — the same records the Cashier Manager sees. Yellow rows are company credit not received yet. Open a receipt to see its items and print it again.", "ທຸກບິນທີ່ປິດຢູ່ເຄື່ອງຂາຍ — ຂໍ້ມູນດຽວກັບທີ່ຫົວໜ້າແຄັດເຊຍເຫັນ. ແຖວສີເຫຼືອງ = ສິນເຊື່ອບໍລິສັດ ທີ່ຍັງບໍ່ໄດ້ຮັບເງິນ. ກົດບິນເພື່ອເບິ່ງລາຍການ ແລະ ພິມຄືນ.")}</Lede>
      <div className="land-row">
        <Field label={tr("From", "ຈາກວັນທີ")}>
          <input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} />
        </Field>
        <Field label={tr("To", "ຫາວັນທີ")}>
          <input type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} />
        </Field>
        <Field label={tr("Property", "ຣີສອດ")}>
          <PropertySelect value={prop} onChange={(p) => { setProp(p); setOutlet(""); }} />
        </Field>
        <Field label={tr("Outlet", "ຈຸດຂາຍ")}>
          <select value={outlet} onChange={(e) => setOutlet(e.target.value)}>
            <option value="">{tr("All outlets", "ທຸກຈຸດຂາຍ")}</option>
            {(outlets.data ?? []).filter((o) => !prop || o.property_id === prop).map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </Field>
        <Field label={tr("Payment", "ການຊຳລະ")}>
          <select value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="">{tr("All", "ທັງໝົດ")}</option>
            {["cash", "card", "qr", "room", "credit", "comp"].map((m) => (
              <option key={m} value={m}>{methodLabel(m)}</option>
            ))}
          </select>
        </Field>
        <Field label={tr("Search", "ຊອກຫາ")} grow={2}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Receipt, table, item or company…", "ເລກບິນ, ໂຕະ, ລາຍການ ຫຼື ບໍລິສັດ…")} />
        </Field>
      </div>
      <div className="kpi-row" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <KpiCard dark label={tr("Sales shown", "ຍອດຂາຍທີ່ສະແດງ")} value={lak(sum((s) => s.total))} sub={tr(`${rows.length} bills`, `${rows.length} ບິນ`)} />
        <KpiCard tone="moss" label={tr("Service charge in these", "ຄ່າບໍລິການໃນນີ້")} value={lak(sum((s) => s.service_charge))} sub={tr("Feeds HR's service charge pool", "ເຂົ້າກອງຄ່າບໍລິການຂອງ HR")} />
        <KpiCard tone="clay" label={tr("Credit not received", "ສິນເຊື່ອທີ່ຍັງບໍ່ໄດ້ຮັບ")} value={lak(sum((s) => s.unpaid))} sub={tr(`${rows.filter((s) => s.unpaid > 0).length} bills`, `${rows.filter((s) => s.unpaid > 0).length} ບິນ`)} />
      </div>
      <div className="fin-actions" style={{ justifyContent: "flex-end", marginBottom: 8 }}>
        <button type="button" className="mini-btn" disabled={!rows.length} onClick={() => downloadCSV(`sales-${from}_${to}.csv`, [
          [tr("Date", "ວັນທີ"), tr("Time", "ເວລາ"), tr("Receipt", "ເລກບິນ"), tr("Table / type", "ໂຕະ / ປະເພດ"), tr("Outlet", "ຈຸດຂາຍ"), tr("Payment", "ການຊຳລະ"), tr("Amount", "ຈຳນວນເງິນ"), tr("Service charge", "ຄ່າບໍລິການ"), tr("Server", "ຜູ້ບໍລິການ"), tr("Cashier", "ແຄັດເຊຍ")],
          ...rows.map((s) => [s.closed_at.slice(0, 10), fmtTime(s.closed_at), s.bill_no, s.table || tr("Retail sale", "ຂາຍຍ່ອຍ"), s.outlet, s.methods.split(", ").map(methodLabel).join(" + "), s.total, s.service_charge, s.server, s.cashier]),
        ])}>
          {tr("Export to Excel", "ສົ່ງອອກ Excel")}
        </button>
      </div>
      <DataState loading={list.isLoading} error={list.error}>
        <Table head={[tr("Date", "ວັນທີ"), tr("Receipt", "ເລກບິນ"), tr("Table / type", "ໂຕະ / ປະເພດ"), tr("Outlet", "ຈຸດຂາຍ"), tr("Payment", "ການຊຳລະ"), tr("Amount", "ຈຳນວນເງິນ"), tr("Server / cashier", "ຜູ້ບໍລິການ / ແຄັດເຊຍ")]}>
          {rows.length === 0 && <EmptyRow cols={7}>{tr("No sales match.", "ບໍ່ພົບການຂາຍ.")}</EmptyRow>}
          {rows.map((s) => (
            <tr key={s.id} className={s.unpaid > 0 ? "fin-row-unpaid" : ""} onClick={() => setOpen(s)} style={{ cursor: "pointer" }}>
              <td style={{ whiteSpace: "nowrap" }}>
                {fmtDate(s.closed_at.slice(0, 10))} <span className="c-soft">{fmtTime(s.closed_at)}</span>
              </td>
              <td className="mono">{s.bill_no}</td>
              <td>{s.kind === "retail" ? tr("Retail sale", "ຂາຍຍ່ອຍ") : s.table || "—"}</td>
              <td>
                {s.outlet}
                <div className="hint">{s.property}</div>
              </td>
              <td>
                {s.methods.split(", ").filter(Boolean).map(methodLabel).join(" + ") || "—"}
                {s.company && <div className="hint">{s.company}</div>}
              </td>
              <td className="mono">{lak(s.total)}</td>
              <td>
                {s.server || "—"}
                {s.cashier && s.cashier !== s.server && <div className="hint">{s.cashier}</div>}
              </td>
            </tr>
          ))}
        </Table>
      </DataState>
      <Modal wide open={!!open} onClose={() => setOpen(null)} title={open ? tr(`Receipt ${open.bill_no}`, `ບິນ ${open.bill_no}`) : ""}>
        {open && <Receipt id={open.id} />}
      </Modal>
    </div>
  );
}

function Receipt({ id }: { id: string }) {
  const d = useSaleDetail(id);
  return (
    <DataState loading={d.isLoading} error={d.error}>
      {d.data && (
        <div className="modal-form">
          <p className="hint" style={{ marginTop: 0 }}>
            {d.data.bill.outlet} · {fmtDate(d.data.bill.closed_at.slice(0, 10))} {fmtTime(d.data.bill.closed_at)}
          </p>
          <Table head={[tr("Item", "ລາຍການ"), tr("Qty", "ຈຳນວນ"), tr("Price", "ລາຄາ"), tr("Total", "ລວມ")]}>
            {d.data.items.map((i, k) => (
              <tr key={k}>
                <td>{i.name}</td>
                <td className="mono">{i.qty}</td>
                <td className="mono">{lak(i.price)}</td>
                <td className="mono">{lak(i.qty * i.price)}</td>
              </tr>
            ))}
          </Table>
          <div className="fin-receipt-sum">
            <span>{tr("Subtotal", "ລວມຍ່ອຍ")}</span><b className="mono">{lak(d.data.bill.subtotal)}</b>
            {d.data.bill.discount > 0 && (<><span>{tr("Discount", "ສ່ວນຫຼຸດ")}</span><b className="mono">−{lak(d.data.bill.discount)}</b></>)}
            {d.data.bill.service_charge > 0 && (<><span>{tr("Service charge", "ຄ່າບໍລິການ")}</span><b className="mono">{lak(d.data.bill.service_charge)}</b></>)}
            {d.data.bill.vat > 0 && (<><span>VAT</span><b className="mono">{lak(d.data.bill.vat)}</b></>)}
            <span className="strong">{tr("Total", "ລວມທັງໝົດ")}</span><b className="mono strong">{lak(d.data.bill.total)}</b>
          </div>
          <h3 className="fin-section-t">{tr("Payments", "ການຊຳລະ")}</h3>
          {d.data.payments.map((p, k) => (
            <p key={k} className="hint" style={{ margin: "2px 0" }}>
              {methodLabel(p.method)} · {p.currency !== "LAK" ? `${p.currency} ${p.amount.toLocaleString()} = ` : ""}{lak(p.amount_lak)}
              {p.reference && ` · ${p.reference}`} · {p.cashier} {fmtTime(p.paid_at)}
            </p>
          ))}
          <div className="modal-actions">
            <button type="button" className="submit-btn" onClick={() => printReceipt(d.data!)}>
              {tr("Print again", "ພິມຄືນ")}
            </button>
          </div>
        </div>
      )}
    </DataState>
  );
}

function printReceipt(d: SaleDetail) {
  const w = window.open("", "_blank", "width=380,height=640");
  if (!w) return;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const row = (a: string, b: string, strong = false) => `<tr${strong ? ' style="font-weight:700"' : ""}><td>${esc(a)}</td><td style="text-align:right">${esc(b)}</td></tr>`;
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(d.bill.bill_no)}</title><style>
    @page { size: 80mm auto; margin: 4mm } body { font-family: "Noto Sans Lao", Arial, sans-serif; font-size: 11pt; width: 72mm }
    h1 { font-size: 13pt; text-align: center; margin: 0 0 2mm } p { text-align: center; margin: 0 0 3mm; font-size: 9pt }
    table { width: 100%; border-collapse: collapse } td { padding: 1mm 0; vertical-align: top } hr { border: none; border-top: 1px dashed #000 }
  </style></head><body><h1>${esc(d.bill.outlet)}</h1><p>${esc(d.bill.bill_no)} · ${esc(d.bill.closed_at.slice(0, 16).replace("T", " "))}<br>${esc(tr("COPY", "ສຳເນົາ"))}</p>
  <table>${d.items.map((i) => row(`${i.qty} × ${i.name}`, lak(i.qty * i.price))).join("")}</table><hr><table>
  ${row(tr("Subtotal", "ລວມຍ່ອຍ"), lak(d.bill.subtotal))}${d.bill.discount ? row(tr("Discount", "ສ່ວນຫຼຸດ"), "-" + lak(d.bill.discount)) : ""}
  ${d.bill.service_charge ? row(tr("Service charge", "ຄ່າບໍລິການ"), lak(d.bill.service_charge)) : ""}${d.bill.vat ? row("VAT", lak(d.bill.vat)) : ""}
  ${row(tr("Total", "ລວມທັງໝົດ"), lak(d.bill.total), true)}</table><hr><table>${d.payments.map((p) => row(methodLabel(p.method), lak(p.amount_lak))).join("")}</table>
  <script>window.onload=()=>{window.print();}</script></body></html>`);
  w.document.close();
}
