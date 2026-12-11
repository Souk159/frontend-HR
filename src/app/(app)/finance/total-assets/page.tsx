"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { useAssets, useFinOutlets } from "@/features/finance/api";
import { KpiCard, PropertySelect, downloadCSV } from "@/features/finance/components";

/** v249 Total assets: the asset register, read-only, by property and outlet. */
export default function TotalAssetsPage() {
  const [prop, setProp] = useState("");
  const [outlet, setOutlet] = useState("");
  const [q, setQ] = useState("");
  const outlets = useFinOutlets();
  const list = useAssets({ property_id: prop || undefined, outlet_id: outlet || undefined, q: q.trim() || undefined });
  const live = (list.data ?? []).filter((a) => a.status !== "removed");
  const byProp = new Map<string, { n: number; price: number; book: number }>();
  for (const a of live) {
    const k = a.property || "—";
    const v = byProp.get(k) ?? { n: 0, price: 0, book: 0 };
    byProp.set(k, { n: v.n + 1, price: v.price + a.price, book: v.book + a.book_value });
  }
  return (
    <div className="subview">
      <Lede>{tr("Mirrors the asset register — read-only here. Filters work together.", "ສະແດງຕາມທະບຽນຊັບສິນ — ເບິ່ງໄດ້ຢ່າງດຽວ. ຕົວກອງໃຊ້ຮ່ວມກັນໄດ້.")}</Lede>
      <div className="land-row">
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
        <Field label={tr("Search", "ຊອກຫາ")} grow={2}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Name or asset ID", "ຊື່ ຫຼື ລະຫັດ")} />
        </Field>
        <div className="fin-actions">
          <button type="button" className="mini-btn" disabled={!live.length} onClick={() => downloadCSV("total-assets.csv", [
            [tr("ID", "ລະຫັດ"), tr("Asset", "ຊັບສິນ"), tr("Category", "ປະເພດ"), tr("Property", "ຣີສອດ"), tr("Outlet", "ຈຸດຂາຍ"), tr("Bought", "ວັນຊື້"), tr("Price", "ລາຄາ"), tr("Per month", "ຕໍ່ເດືອນ"), tr("Book value", "ມູນຄ່າປັດຈຸບັນ")],
            ...live.map((a) => [a.code, a.name, a.category, a.property, a.outlet, a.date ?? "", a.price, Math.round(a.monthly), Math.round(a.book_value)]),
          ])}>
            {tr("Export to Excel", "ສົ່ງອອກ Excel")}
          </button>
        </div>
      </div>
      <div className="kpi-row" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <KpiCard dark label={tr("Bought for", "ມູນຄ່າຊື້")} value={lak(live.reduce((s, a) => s + a.price, 0))} sub={tr(`${live.length} assets`, `${live.length} ລາຍການ`)} />
        <KpiCard tone="moss" label={tr("Book value now", "ມູນຄ່າປັດຈຸບັນ")} value={lak(live.reduce((s, a) => s + a.book_value, 0))} />
        <KpiCard tone="gold" label={tr("Depreciation / month", "ຄ່າເສື່ອມ / ເດືອນ")} value={lak(live.filter((a) => a.book_value > 0).reduce((s, a) => s + a.monthly, 0))} />
      </div>
      {byProp.size > 1 && (
        <div className="card">
          <Table head={[tr("Property", "ຣີສອດ"), tr("Assets", "ຈຳນວນ"), tr("Bought for", "ມູນຄ່າຊື້"), tr("Book value", "ມູນຄ່າປັດຈຸບັນ")]}>
            {[...byProp].map(([p, v]) => (
              <tr key={p}><td>{p}</td><td className="mono">{v.n}</td><td className="mono">{lak(v.price)}</td><td className="mono">{lak(v.book)}</td></tr>
            ))}
          </Table>
        </div>
      )}
      <DataState loading={list.isLoading} error={list.error}>
        <Table head={[tr("ID", "ລະຫັດ"), tr("Asset", "ຊັບສິນ"), tr("Property / outlet", "ຣີສອດ / ຈຸດຂາຍ"), tr("Bought", "ວັນຊື້"), tr("Price", "ລາຄາ"), tr("Per month", "ຕໍ່ເດືອນ"), tr("Book value", "ມູນຄ່າປັດຈຸບັນ")]}>
          {live.length === 0 && <EmptyRow cols={7}>{tr("No assets match.", "ບໍ່ພົບຊັບສິນ.")}</EmptyRow>}
          {live.map((a) => (
            <tr key={a.id}>
              <td className="mono">{a.code}</td>
              <td><b>{a.name}</b>{a.status === "maintenance" && <div className="hint">🔧 {tr("Under maintenance", "ກຳລັງສ້ອມແປງ")}</div>}</td>
              <td>{a.property || "—"}{a.outlet && <div className="hint">{a.outlet}</div>}</td>
              <td>{fmtDate(a.date)}</td>
              <td className="mono">{lak(a.price)}</td>
              <td className="mono">{lak(a.monthly)}</td>
              <td className="mono">{lak(a.book_value)}</td>
            </tr>
          ))}
        </Table>
      </DataState>
    </div>
  );
}
