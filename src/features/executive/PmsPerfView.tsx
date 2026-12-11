"use client";

import { Fragment, useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak, today } from "@/lib/format";
import { useWorkspaces } from "@/components/shell/WorkspaceShell";
import { usePmsPerf, type PmsRow } from "@/features/executive/api";
import { PropSelect } from "@/features/executive/ui";
import { KpiCard, Tabs, downloadCSV } from "@/features/finance/components";

type Tab = "perf" | "chan";

const sumRows = (label: string, rows: PmsRow[]): PmsRow => {
  const avail = rows.reduce((s, r) => s + r.avail, 0);
  const occ = rows.reduce((s, r) => s + r.occ, 0);
  const rev = rows.reduce((s, r) => s + r.rev, 0);
  return { label, avail, occ, rev, occ_pct: avail ? (occ / avail) * 100 : 0, adr: occ ? rev / occ : 0, revpar: avail ? rev / avail : 0 };
};

/** v249 Rooms performance: occupancy, ADR and RevPAR by day / week / month / year, and revenue by booking channel.
 *  Used by Executive (all resorts, picker) and by Front Office (`fixed` = the desk's resort, served from /fo/performance). */
export function PmsPerfView({ fixed }: { fixed?: string }) {
  const ws = useWorkspaces();
  const gm = ws.data?.role === "gm" || !!fixed;
  const [tab, setTab] = useState<Tab>("perf");
  const [mode, setMode] = useState("day");
  const [from, setFrom] = useState(today().slice(0, 8) + "01");
  const [to, setTo] = useState(today());
  const [year, setYear] = useState(today().slice(0, 4));
  const [prop, setProp] = useState("");
  const [seg, setSeg] = useState("");
  const d = usePmsPerf({ mode, from: mode === "day" ? from : undefined, to: mode === "day" ? to : undefined, year: mode === "week" || mode === "month" ? year : undefined, property: fixed || (gm ? undefined : prop || undefined), seg: seg || undefined }, fixed ? "/fo/performance" : undefined);
  const x = d.data;
  const rows = x?.rows ?? [];
  // day view: a subtotal after each month
  const groups: [string, PmsRow[]][] = [];
  for (const r of rows) {
    const g = r.group ?? "";
    if (!groups.length || groups[groups.length - 1][0] !== g) groups.push([g, []]);
    groups[groups.length - 1][1].push(r);
  }
  function exportCSV() {
    if (!x) return;
    if (tab === "perf") downloadCSV(`rooms-${mode}`, [["Period", "Available", "Sold", "Occupancy %", "ADR", "RevPAR", "Revenue"], ...[...rows, x.total].map((r) => [r.label, r.avail, r.occ, r.occ_pct.toFixed(1), Math.round(r.adr), Math.round(r.revpar), r.rev])]);
    else downloadCSV(`rooms-channels-${mode}`, [["Channel", "Segment", "Room nights", "Revenue", "ADR"], ...x.channels.map((c) => [c.name, c.cat, c.occ, c.rev, Math.round(c.adr)])]);
  }
  const line = (r: PmsRow, cls = "") => (
    <tr key={r.label + cls} className={cls}>
      <td>{r.label === "Total" ? tr("Total", "ລວມ") : r.label}</td>
      <td className="mono">{r.avail}</td>
      <td className="mono">{r.occ}</td>
      <td className="mono">{r.occ_pct.toFixed(1)}%</td>
      <td className="mono">{lak(r.adr)}</td>
      <td className="mono">{lak(r.revpar)}</td>
      <td className="mono">{lak(r.rev)}</td>
    </tr>
  );
  return (
    <div className="subview">
      <Lede>{tr("How the rooms are selling: occupancy, average daily rate (ADR) and revenue per available room (RevPAR), from the front-desk bookings.", "ການຂາຍຫ້ອງພັກ: ອັດຕາເຂົ້າພັກ, ລາຄາສະເລ່ຍຕໍ່ຄືນ (ADR) ແລະ ລາຍຮັບຕໍ່ຫ້ອງທີ່ມີ (RevPAR), ຈາກການຈອງຢູ່ໜ້າເຄົາເຕີ.")}</Lede>
      <Tabs<Tab> value={tab} onChange={setTab} items={[["perf", tr("Occupancy · ADR · RevPAR", "ອັດຕາເຂົ້າພັກ · ADR · RevPAR")], ["chan", tr("Revenue by channel", "ລາຍຮັບຕາມຊ່ອງທາງ")]]} />
      <div className="land-row">
        <Field label={tr("View", "ມຸມມອງ")}>
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="day">{tr("Daily", "ລາຍວັນ")}</option>
            <option value="week">{tr("Weekly", "ລາຍອາທິດ")}</option>
            <option value="month">{tr("Monthly", "ລາຍເດືອນ")}</option>
            <option value="year">{tr("Yearly (last 3)", "ລາຍປີ (3 ປີ)")}</option>
          </select>
        </Field>
        {mode === "day" && (
          <>
            <Field label={tr("From", "ຈາກ")}><input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} /></Field>
            <Field label={tr("To", "ຫາ")}><input type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} /></Field>
          </>
        )}
        {(mode === "week" || mode === "month") && (
          <Field label={tr("Year", "ປີ")}><input type="number" value={year} onChange={(e) => setYear(e.target.value)} style={{ maxWidth: 100 }} /></Field>
        )}
        {!gm && <Field label={tr("Property", "ຣີສອດ")}><PropSelect value={prop} onChange={setProp} /></Field>}
        <Field label={tr("Segment", "ກຸ່ມລູກຄ້າ")}>
          <select value={seg} onChange={(e) => setSeg(e.target.value)}>
            <option value="">{tr("All", "ທັງໝົດ")}</option>
            <option value="Direct">{tr("Direct", "ໂດຍກົງ")}</option>
            <option value="TA">{tr("Travel agent", "ບໍລິສັດທ່ອງທ່ຽວ")}</option>
            <option value="OTA">OTA</option>
          </select>
        </Field>
        <button type="button" className="mini-btn" style={{ alignSelf: "flex-end", marginBottom: 12 }} disabled={!x} onClick={exportCSV}>⬇ CSV</button>
      </div>
      <DataState loading={d.isLoading} error={d.error}>
        {x && (
          <>
            <div className="kpi-row">
              <KpiCard dark label={tr("Occupancy", "ອັດຕາເຂົ້າພັກ")} value={`${x.total.occ_pct.toFixed(1)}%`} sub={tr(`${x.total.occ} of ${x.total.avail} room nights · ${x.rooms} rooms`, `${x.total.occ} ຈາກ ${x.total.avail} ຫ້ອງ-ຄືນ · ${x.rooms} ຫ້ອງ`)} />
              <KpiCard tone="gold" label="ADR" value={lak(x.total.adr)} sub={tr("Average rate per sold room", "ລາຄາສະເລ່ຍຕໍ່ຫ້ອງທີ່ຂາຍ")} />
              <KpiCard tone="moss" label="RevPAR" value={lak(x.total.revpar)} sub={tr("Revenue per available room", "ລາຍຮັບຕໍ່ຫ້ອງທີ່ມີ")} />
              <KpiCard label={tr("Room revenue", "ລາຍຮັບຫ້ອງພັກ")} value={lak(x.total.rev)} sub={`${x.from} – ${x.to}`} />
            </div>
            {tab === "perf" ? (
              <Table head={[tr("Period", "ໄລຍະ"), tr("Available", "ຫ້ອງທີ່ມີ"), tr("Sold", "ຂາຍໄດ້"), tr("Occupancy", "ອັດຕາເຂົ້າພັກ"), "ADR", "RevPAR", tr("Revenue", "ລາຍຮັບ")]}>
                {rows.length === 0 && <EmptyRow cols={7}>{tr("No rooms set up yet.", "ຍັງບໍ່ມີຫ້ອງພັກ.")}</EmptyRow>}
                {mode === "day"
                  ? groups.map(([g, rs]) => (
                      <Fragment key={g}>
                        {rs.map((r) => line(r))}
                        {groups.length > 1 && line(sumRows(tr(`Subtotal ${g}`, `ລວມຍ່ອຍ ${g}`), rs), "row-sub")}
                      </Fragment>
                    ))
                  : rows.map((r) => line(r))}
                {rows.length > 0 && line(x.total, "row-total")}
              </Table>
            ) : (
              <Table head={[tr("Channel", "ຊ່ອງທາງ"), tr("Segment", "ກຸ່ມ"), tr("Room nights", "ຫ້ອງ-ຄືນ"), tr("Revenue", "ລາຍຮັບ"), "ADR", tr("Share", "ສ່ວນແບ່ງ")]}>
                {x.channels.length === 0 && <EmptyRow cols={6}>{tr("No bookings in this period.", "ບໍ່ມີການຈອງໃນໄລຍະນີ້.")}</EmptyRow>}
                {x.channels.map((c) => (
                  <tr key={c.name}>
                    <td><b>{c.name}</b></td>
                    <td><span className={c.cat === "OTA" ? "tag-pending" : c.cat === "TA" ? "tag-muted" : "tag-ok"}>{c.cat}</span></td>
                    <td className="mono">{c.occ}</td>
                    <td className="mono">{lak(c.rev)}</td>
                    <td className="mono">{lak(c.adr)}</td>
                    <td className="mono">{x.total.rev ? ((c.rev / x.total.rev) * 100).toFixed(1) : "0.0"}%</td>
                  </tr>
                ))}
              </Table>
            )}
          </>
        )}
      </DataState>
    </div>
  );
}
