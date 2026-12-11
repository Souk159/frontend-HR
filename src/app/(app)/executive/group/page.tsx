"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak, today } from "@/lib/format";
import { useOverview } from "@/features/executive/api";
import { downloadCSV } from "@/features/finance/components";

/** v249 Group view: every property side by side — today's sales, rooms, people and assets. */
export default function ExecGroup() {
  const [date, setDate] = useState(today());
  const o = useOverview(date, "");
  const ps = o.data?.properties ?? [];
  const max = Math.max(1, ...ps.map((p) => p.revenue));
  return (
    <div className="subview">
      <Lede>{tr("Each property next to the others for the chosen day.", "ແຕ່ລະຣີສອດທຽບກັນ ສຳລັບມື້ທີ່ເລືອກ.")}</Lede>
      <div className="land-row">
        <Field label={tr("Date", "ວັນທີ")}><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
        <button type="button" className="mini-btn" style={{ alignSelf: "flex-end", marginBottom: 12 }} disabled={!ps.length}
          onClick={() => downloadCSV(`group-${date}`, [["Property", "Revenue", "Covers", "Occupancy %", "In house", "Staff", "Assets", "Food cost %"], ...ps.map((p) => [p.name, p.revenue, p.covers, p.occupancy.toFixed(1), p.in_house, p.staff, p.assets, p.food_cost_pct.toFixed(1)])])}>
          ⬇ CSV
        </button>
      </div>
      <DataState loading={o.isLoading} error={o.error}>
        <Table head={[tr("Property", "ຣີສອດ"), tr("Revenue", "ລາຍຮັບ"), "", tr("Covers", "ແຂກ"), tr("Occupancy", "ອັດຕາເຂົ້າພັກ"), tr("In house", "ພັກຢູ່"), tr("Staff", "ພະນັກງານ"), tr("Assets", "ຊັບສິນ"), tr("Food cost", "ຕົ້ນທຶນອາຫານ")]}>
          {ps.length === 0 && <EmptyRow cols={9}>{tr("No properties yet.", "ຍັງບໍ່ມີຣີສອດ.")}</EmptyRow>}
          {ps.map((p) => (
            <tr key={p.id}>
              <td><b>{p.name}</b></td>
              <td className="mono">{lak(p.revenue)}</td>
              <td style={{ width: "18%" }}><div className="fin-bar"><i style={{ width: `${(p.revenue / max) * 100}%` }} /></div></td>
              <td className="mono">{p.covers}</td>
              <td className="mono">{p.occupancy.toFixed(0)}%</td>
              <td className="mono">{p.in_house}</td>
              <td className="mono">{p.staff}</td>
              <td className="mono">{lak(p.assets)}</td>
              <td className={`mono${p.food_cost_pct > 35 ? " c-clay" : ""}`}>{p.food_cost_pct.toFixed(1)}%</td>
            </tr>
          ))}
        </Table>
      </DataState>
    </div>
  );
}
