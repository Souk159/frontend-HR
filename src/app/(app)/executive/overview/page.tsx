"use client";

import { useEffect, useState } from "react";
import { DataState, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak, today } from "@/lib/format";
import { useFinDetail, useOverview, type Overview } from "@/features/executive/api";
import { AlertList, Bars, PropSelect, delta } from "@/features/executive/ui";
import { KpiCard, Tabs, downloadCSV, pct } from "@/features/finance/components";

type Tab = "over" | "fin" | "custom";
const CARDS = () => [
  ["revenue", tr("Revenue today", "ລາຍຮັບມື້ນີ້")],
  ["covers", tr("Covers & bills", "ແຂກ ແລະ ບິນ")],
  ["occupancy", tr("Occupancy", "ອັດຕາເຂົ້າພັກ")],
  ["net", tr("Net profit (MTD)", "ກຳໄລສຸດທິ (ເດືອນນີ້)")],
  ["food", tr("Food cost", "ຕົ້ນທຶນອາຫານ")],
  ["turnover", tr("Staff turnover", "ອັດຕາລາອອກ")],
  ["trend", tr("Revenue trend", "ແນວໂນ້ມລາຍຮັບ")],
  ["alerts", tr("Needs attention", "ຕ້ອງໃສ່ໃຈ")],
] as const;
type Card = ReturnType<typeof CARDS>[number][0];
const KEY = "exec.overview.cards";

/** v249 COO / CEO overview: the group's day, month and people at a glance — the cards are yours to pick. */
export default function ExecOverview() {
  const [tab, setTab] = useState<Tab>("over");
  const [date, setDate] = useState(today());
  const [prop, setProp] = useState("");
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the browser after mount
      if (Array.isArray(v)) setHidden(v);
    } catch {}
  }, []);
  function toggle(k: string) {
    const v = hidden.includes(k) ? hidden.filter((x) => x !== k) : [...hidden, k];
    setHidden(v);
    localStorage.setItem(KEY, JSON.stringify(v));
  }
  const o = useOverview(date, prop);
  return (
    <div className="subview dash">
      <Tabs<Tab> value={tab} onChange={setTab} items={[["over", tr("Overview", "ພາບລວມ")], ["fin", tr("Financial detail", "ລາຍລະອຽດການເງິນ")], ["custom", tr("Customize", "ປັບແຕ່ງ")]]} />
      {tab !== "custom" && (
        <div className="land-row">
          <Field label={tr("Property", "ຣີສອດ")}><PropSelect value={prop} onChange={setProp} /></Field>
          {tab === "over" && <Field label={tr("Date", "ວັນທີ")}><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>}
        </div>
      )}
      {tab === "over" && (
        <DataState loading={o.isLoading} error={o.error}>
          {o.data && <OverviewCards o={o.data} show={(k: Card) => !hidden.includes(k)} />}
        </DataState>
      )}
      {tab === "fin" && <FinDetail prop={prop} />}
      {tab === "custom" && (
        <div className="card">
          <Lede>{tr("Pick the cards you want on your overview. Saved on this browser.", "ເລືອກບັດທີ່ຢາກເຫັນໃນພາບລວມ. ບັນທຶກໄວ້ໃນບຣາວເຊີນີ້.")}</Lede>
          {CARDS().map(([k, label]) => (
            <label key={k} className="check-row">
              <input type="checkbox" checked={!hidden.includes(k)} onChange={() => toggle(k)} /> {label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function OverviewCards({ o, show }: { o: Overview; show: (k: Card) => boolean }) {
  const names = o.properties.map((p) => p.name);
  function exportCSV() {
    downloadCSV(`overview-${o.date}`, [
      ["Date", ...names, "Total"],
      ...o.trend.map((t) => [t.date, ...o.properties.map((p) => t.by[p.name] ?? 0), t.total]),
    ]);
  }
  return (
    <>
      <div className="kpi-row">
        {show("revenue") && <KpiCard dark label={tr("Revenue", "ລາຍຮັບ")} value={lak(o.revenue)} sub={delta(o.revenue, o.revenue_last_week) || tr("Point of sale", "ຈາກເຄື່ອງຂາຍ")} />}
        {show("covers") && <KpiCard label={tr("Covers · bills", "ແຂກ · ບິນ")} value={`${o.covers} · ${o.bills}`} sub={tr(`Average bill ${lak(o.bills ? o.revenue / o.bills : 0)}`, `ບິນສະເລ່ຍ ${lak(o.bills ? o.revenue / o.bills : 0)}`)} />}
        {show("occupancy") && <KpiCard tone="gold" label={tr("Occupancy", "ອັດຕາເຂົ້າພັກ")} value={`${o.occupancy.toFixed(0)}%`} sub={tr(`${o.booked} booked · ${o.in_house} in house`, `ຈອງ ${o.booked} · ພັກຢູ່ ${o.in_house}`)} />}
        {show("net") && <KpiCard tone={o.net_mtd < 0 ? "clay" : "moss"} label={tr("Net profit (MTD)", "ກຳໄລສຸດທິ (ເດືອນນີ້)")} value={lak(o.net_mtd)} sub={tr(`Margin ${pct(o.net_mtd, o.rev_mtd)}`, `ອັດຕາ ${pct(o.net_mtd, o.rev_mtd)}`)} />}
        {show("food") && <KpiCard tone={o.food_cost_pct > 35 ? "clay" : "moss"} label={tr("Food cost", "ຕົ້ນທຶນອາຫານ")} value={`${o.food_cost_pct.toFixed(1)}%`} sub={tr("Target ≤ 35%", "ເປົ້າ ≤ 35%")} />}
        {show("turnover") && <KpiCard tone="clay" label={tr("Staff turnover", "ອັດຕາລາອອກ")} value={`${o.turnover_pct.toFixed(1)}%`} sub={tr(`${o.resigned_12m} left in 12 months · ${o.staff} staff`, `ອອກ ${o.resigned_12m} ໃນ 12 ເດືອນ · ${o.staff} ຄົນ`)} />}
      </div>
      <div className="dash-grid">
        {show("trend") && (
          <div className="card">
            <h3 className="dash-h">{tr(`Revenue, last ${o.trend.length} days`, `ລາຍຮັບ ${o.trend.length} ມື້ຜ່ານມາ`)} <button type="button" className="mini-btn" onClick={exportCSV}>⬇ CSV</button></h3>
            <Bars rows={o.trend.map((t) => ({ label: t.date.slice(8), value: t.total }))} fmt={lak} />
          </div>
        )}
        {show("alerts") && (
          <div className="card">
            <h3 className="dash-h">{tr("Needs attention", "ຕ້ອງໃສ່ໃຈ")}</h3>
            <AlertList alerts={o.alerts} />
          </div>
        )}
      </div>
    </>
  );
}

function FinDetail({ prop }: { prop: string }) {
  const [mode, setMode] = useState("day");
  const [month, setMonth] = useState(today().slice(0, 7));
  const [year, setYear] = useState(today().slice(0, 4));
  const f = useFinDetail(mode, month, year, prop);
  const body = f.data?.rows ?? [];
  const sum = (k: "rev" | "cogs" | "oh" | "ebitda" | "ebit" | "net") => body.reduce((s, r) => s + r[k], 0);
  const rows = body.length ? [...body, { label: "Total", rev: sum("rev"), cogs: sum("cogs"), oh: sum("oh"), ebitda: sum("ebitda"), ebit: sum("ebit"), net: sum("net") }] : [];
  const head = ["", tr("Revenue", "ລາຍຮັບ"), "COGS", tr("Overheads", "ຄ່າໃຊ້ຈ່າຍ"), "EBITDA", "EBIT", tr("Net", "ສຸດທິ"), tr("Margin", "ອັດຕາ")];
  return (
    <>
      <div className="land-row">
        <Field label={tr("View", "ມຸມມອງ")}>
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="day">{tr("Days of a month", "ລາຍວັນຂອງເດືອນ")}</option>
            <option value="month">{tr("Months of a year", "ລາຍເດືອນຂອງປີ")}</option>
            <option value="year">{tr("Last 3 years", "3 ປີຫຼ້າສຸດ")}</option>
          </select>
        </Field>
        {mode === "year" ? null : mode === "day" ? (
          <Field label={tr("Month", "ເດືອນ")}><input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></Field>
        ) : (
          <Field label={tr("Year", "ປີ")}><input type="number" value={year} onChange={(e) => setYear(e.target.value)} style={{ maxWidth: 100 }} /></Field>
        )}
        <button type="button" className="mini-btn" style={{ alignSelf: "flex-end", marginBottom: 12 }} disabled={!rows.length}
          onClick={() => downloadCSV(`fin-detail-${mode}-${mode === "day" ? month : year}`, [["Period", "Revenue", "COGS", "Overheads", "EBITDA", "EBIT", "Net"], ...rows.map((r) => [r.label, r.rev, r.cogs, r.oh, r.ebitda, r.ebit, r.net])])}>
          ⬇ CSV
        </button>
      </div>
      <DataState loading={f.isLoading} error={f.error}>
        <Table head={head}>
          {rows.map((r) => (
            <tr key={r.label} className={r.label === "Total" ? "row-total" : ""}>
              <td>{r.label === "Total" ? tr("Total", "ລວມ") : r.label}</td>
              <td className="mono">{lak(r.rev)}</td>
              <td className="mono">{lak(r.cogs)}</td>
              <td className="mono">{lak(r.oh)}</td>
              <td className="mono">{lak(r.ebitda)}</td>
              <td className="mono">{lak(r.ebit)}</td>
              <td className={`mono${r.net < 0 ? " c-clay" : ""}`}>{lak(r.net)}</td>
              <td className="mono">{pct(r.net, r.rev)}</td>
            </tr>
          ))}
        </Table>
      </DataState>
    </>
  );
}
