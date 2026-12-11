"use client";

import { useState } from "react";
import { DataState, Field, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { useWorkspaces } from "@/components/shell/WorkspaceShell";
import { useGMDash } from "@/features/executive/api";
import { AlertList, Bars, PropSelect, WaitingCards, delta } from "@/features/executive/ui";
import { KpiCard, methodLabel } from "@/features/finance/components";

/** v249 GM dashboard: today at my resort — sales, covers, food cost, and what waits for my signature. */
export default function GMDashboard() {
  const ws = useWorkspaces();
  const gm = ws.data?.role === "gm";
  const [prop, setProp] = useState("");
  const d = useGMDash(gm ? "" : prop || "all");
  const x = d.data;
  const hours = (x?.hours ?? []).filter((h) => h.total > 0);
  return (
    <div className="subview dash">
      {!gm && (
        <div className="land-row">
          <Field label={tr("Property", "ຣີສອດ")}>
            <PropSelect value={prop} onChange={setProp} />
          </Field>
        </div>
      )}
      <DataState loading={d.isLoading} error={d.error}>
        {x && (
          <>
            <p className="hint">{x.property || tr("All properties", "ທຸກຣີສອດ")} · {fmtDate(x.date)}</p>
            <WaitingCards w={x.waiting} top={false} />
            <div className="kpi-row">
              <KpiCard dark label={tr("Revenue today", "ລາຍຮັບມື້ນີ້")} value={lak(x.revenue)} sub={delta(x.revenue, x.revenue_last_week) || tr("Point of sale", "ຈາກເຄື່ອງຂາຍ")} />
              <KpiCard label={tr("Covers", "ແຂກ")} value={x.covers} sub={delta(x.covers, x.covers_last_week) || tr("Guests served today", "ແຂກທີ່ບໍລິການມື້ນີ້")} />
              <KpiCard label={tr("Bills", "ບິນ")} value={x.bills} sub={delta(x.bills, x.bills_last_week) || tr(`Average ${lak(x.bills ? x.revenue / x.bills : 0)}`, `ສະເລ່ຍ ${lak(x.bills ? x.revenue / x.bills : 0)}`)} />
              <KpiCard tone={x.food_cost_pct > 35 ? "clay" : "moss"} label={tr("Food cost today", "ຕົ້ນທຶນອາຫານມື້ນີ້")} value={`${x.food_cost_pct.toFixed(1)}%`} sub={tr("Recipe cost ÷ sales (target ≤ 35%)", "ຕົ້ນທຶນສູດ ÷ ຍອດຂາຍ (ເປົ້າ ≤ 35%)")} />
            </div>
            <div className="dash-grid">
              <div className="card">
                <h3 className="dash-h">{tr("Needs attention", "ຕ້ອງໃສ່ໃຈ")}</h3>
                <AlertList alerts={x.alerts} />
              </div>
              <div className="card">
                <h3 className="dash-h">{tr("Sales by hour", "ຍອດຂາຍຕາມຊົ່ວໂມງ")}</h3>
                {hours.length === 0 ? <p className="empty">{tr("No sales yet today.", "ມື້ນີ້ຍັງບໍ່ມີການຂາຍ.")}</p> : <Bars rows={hours.map((h) => ({ label: `${h.hour}`, value: h.total }))} fmt={lak} />}
                <h3 className="dash-h" style={{ marginTop: 16 }}>{tr("By payment method", "ຕາມວິທີຊຳລະ")}</h3>
                <Table head={[tr("Method", "ວິທີ"), tr("Amount", "ຈຳນວນ")]}>
                  {x.payments.map((p) => (
                    <tr key={p.method}><td>{methodLabel(p.method)}</td><td className="mono">{lak(p.amount)}</td></tr>
                  ))}
                </Table>
              </div>
            </div>
          </>
        )}
      </DataState>
    </div>
  );
}
