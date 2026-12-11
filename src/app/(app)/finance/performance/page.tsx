"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak, thisMonth, today } from "@/lib/format";
import { useFinOutlets, useProductSales } from "@/features/finance/api";
import { PropertySelect, downloadCSV } from "@/features/finance/components";

/** v249 Selling performance: every sale rolled up by product. */
export default function PerformancePage() {
  const [byRange, setByRange] = useState(false);
  const [month, setMonth] = useState(thisMonth());
  const [year, setYear] = useState(thisMonth().slice(0, 4));
  const [mode, setMode] = useState<"month" | "year">("month");
  const [from, setFrom] = useState(`${thisMonth()}-01`);
  const [to, setTo] = useState(today());
  const [prop, setProp] = useState("");
  const [outlet, setOutlet] = useState("");
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const outlets = useFinOutlets();
  const range = byRange ? { from, to } : mode === "year" ? { from: `${year}-01-01`, to: `${year}-12-31` } : { month };
  const list = useProductSales({ ...range, property_id: prop || undefined, outlet_id: outlet || undefined });
  const all = list.data ?? [];
  const cats = [...new Set(all.map((r) => r.category).filter(Boolean))].sort();
  const rows = all.filter((r) => (!cat || r.category === cat) && (!q.trim() || r.product.toLowerCase().includes(q.trim().toLowerCase())));
  const max = rows[0]?.revenue || 1;
  const total = rows.reduce((s, r) => s + r.revenue, 0);

  return (
    <div className="subview">
      <Lede>{tr("Every sale rolled up by product, so you can see what is really selling. Pick a month or year, or a from / to date for day-to-day detail.", "ການຂາຍທັງໝົດ ລວມຕາມສິນຄ້າ ເພື່ອເບິ່ງວ່າອັນໃດຂາຍດີແທ້. ເລືອກເດືອນ ຫຼື ປີ, ຫຼື ຊ່ວງວັນທີ.")}</Lede>
      <div className="land-row">
        <Field label={tr("Period", "ຊ່ວງເວລາ")} style={{ flex: "0 0 auto" }}>
          <div className="todo-tabs" style={{ margin: 0, flexWrap: "nowrap" }}>
            <button type="button" className={!byRange && mode === "month" ? "active" : ""} onClick={() => { setByRange(false); setMode("month"); }}>{tr("Month", "ເດືອນ")}</button>
            <button type="button" className={!byRange && mode === "year" ? "active" : ""} onClick={() => { setByRange(false); setMode("year"); }}>{tr("Year", "ປີ")}</button>
            <button type="button" className={byRange ? "active" : ""} onClick={() => setByRange(true)}>{tr("Date range", "ຊ່ວງວັນທີ")}</button>
          </div>
        </Field>
        {byRange ? (
          <>
            <Field label={tr("From", "ຈາກວັນທີ")}><input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} /></Field>
            <Field label={tr("To", "ຫາວັນທີ")}><input type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} /></Field>
          </>
        ) : mode === "year" ? (
          <Field label={tr("Year", "ປີ")}><input type="number" min={2020} max={2100} value={year} onChange={(e) => setYear(e.target.value)} /></Field>
        ) : (
          <Field label={tr("Month", "ເດືອນ")}><input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></Field>
        )}
        <Field label={tr("Property", "ຣີສອດ")}><PropertySelect value={prop} onChange={(p) => { setProp(p); setOutlet(""); }} /></Field>
        <Field label={tr("Outlet", "ຈຸດຂາຍ")}>
          <select value={outlet} onChange={(e) => setOutlet(e.target.value)}>
            <option value="">{tr("All outlets", "ທຸກຈຸດຂາຍ")}</option>
            {(outlets.data ?? []).filter((o) => !prop || o.property_id === prop).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </Field>
        <Field label={tr("Category", "ໝວດ")}>
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">{tr("All", "ທັງໝົດ")}</option>
            {cats.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label={tr("Search", "ຊອກຫາ")}><input value={q} onChange={(e) => setQ(e.target.value)} /></Field>
        <div className="fin-actions">
          <button type="button" className="mini-btn" disabled={!rows.length} onClick={() => downloadCSV("selling-performance.csv", [
            [tr("Product", "ສິນຄ້າ"), tr("Category", "ໝວດ"), tr("Outlets", "ຈຸດຂາຍ"), tr("Qty sold", "ຈຳນວນຂາຍ"), tr("Bills", "ບິນ"), tr("Revenue", "ລາຍຮັບ")],
            ...rows.map((r) => [r.product, r.category, r.outlets, r.qty, r.bills, r.revenue]),
          ])}>{tr("Export to Excel", "ສົ່ງອອກ Excel")}</button>
        </div>
      </div>
      <DataState loading={list.isLoading} error={list.error}>
        <Table head={[tr("Product", "ສິນຄ້າ"), tr("Category", "ໝວດ"), tr("Outlet", "ຈຸດຂາຍ"), tr("Qty sold", "ຈຳນວນຂາຍ"), "", tr("Revenue", "ລາຍຮັບ")]}>
          {rows.length === 0 && <EmptyRow cols={6}>{tr("No sales in this period.", "ບໍ່ມີການຂາຍໃນຊ່ວງນີ້.")}</EmptyRow>}
          {rows.map((r) => (
            <tr key={r.product + r.category}>
              <td><b>{r.product}</b></td>
              <td>{r.category || "—"}</td>
              <td>{r.outlets}</td>
              <td className="mono">{r.qty}</td>
              <td style={{ width: "24%" }}><div className="fin-bar"><i style={{ width: `${(r.revenue / max) * 100}%` }} /></div></td>
              <td className="mono">{lak(r.revenue)}</td>
            </tr>
          ))}
          {rows.length > 0 && (
            <tr className="fin-total-row"><td colSpan={5}>{tr("Total", "ລວມ")}</td><td className="mono">{lak(total)}</td></tr>
          )}
        </Table>
      </DataState>
    </div>
  );
}
