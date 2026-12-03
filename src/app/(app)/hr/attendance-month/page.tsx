"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Avatar, DataState, Field, Lede, Modal, SectionHead } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { tr } from "@/lib/i18n";
import { fmtDate, thisMonth, today } from "@/lib/format";
import { useMyResort, useProperties } from "@/features/hr/api";

/** One day of one employee, as /hr/attendance/month sends it. */
type Day = { in?: string; out?: string; hours?: number; ot?: number; status?: string; manual?: boolean; punches?: string[]; leave?: string; note?: string };
type Row = {
  user_id: string;
  name: string;
  name_lao: string;
  employee_no: string;
  position: string;
  department: string;
  property_id: string | null;
  property: string;
  photo: string;
  hire_date: string | null;
  resigned_at: string | null;
  days: Record<string, Day>;
  totals: { worked: number; leave: number; hours: number; missing_out: number; ot: number };
};
type MonthData = { month: string; from: string; to: string; staff: Row[] };

const DOW_LO = ["ອາ", "ຈ", "ອ", "ພ", "ພຫ", "ສ", "ສ"];
const DOW_EN = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function monthDays(month: string): string[] {
  const [y, m] = month.split("-").map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
}
/** every day from `from` to `to` (inclusive) */
function rangeDays(from: string, to: string): string[] {
  const out: string[] = [];
  for (let t = Date.parse(from + "T00:00:00Z"), end = Date.parse(to + "T00:00:00Z"); t <= end && out.length < 62; t += 864e5)
    out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}
const weekday = (iso: string) => new Date(iso + "T00:00:00Z").getUTCDay();

/** What a cell shows, and its colour. */
function cellKind(r: Row, iso: string, d: Day | undefined, now: string) {
  if ((r.hire_date && iso < r.hire_date) || (r.resigned_at && iso > r.resigned_at)) return "off";
  if (d?.leave) return "leave";
  if (d?.in && !d.out && iso < now) return "noout";
  if (d?.in || d?.out || d?.manual) return "ok";
  if (iso > now) return "future";
  return "none";
}

export default function AttendanceMonthPage() {
  const [month, setMonth] = useState(thisMonth());
  // or any range of days (a pay period 25 → 24, a week, …)
  const [byRange, setByRange] = useState(false);
  const [from, setFrom] = useState(() => thisMonth() + "-01");
  const [to, setTo] = useState(() => today());
  const [ppError, setPpError] = useState("");
  // fill the range with a payroll month's pay period (e.g. 26 Nov → 25 Dec)
  async function fillPayPeriod(m: string) {
    setPpError("");
    try {
      const r = await api.get<{ period: { start: string; end: string } }>(`/hr/pay-period?month=${m}`);
      setFrom(r.period.start);
      setTo(r.period.end);
      setByRange(true);
    } catch (err) {
      setPpError(errorMessage(err));
    }
  }
  const rangeOk = from <= to && rangeDays(from, to).length <= 62 && Date.parse(to) - Date.parse(from) <= 61 * 864e5;
  const [propertyId, setPropertyId] = useState("");
  const [dept, setDept] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<{ r: Row; iso: string } | null>(null);
  const mine = useMyResort();
  const props = useProperties();
  const qs = byRange ? `from=${from}&to=${to}` : `month=${month}`;
  const data = useQuery({
    queryKey: ["hr", "attendance-month", qs],
    queryFn: () => api.get<MonthData>(`/hr/attendance/month?${qs}`),
    enabled: !byRange || rangeOk,
  });

  const days = useMemo(() => (byRange ? (rangeOk ? rangeDays(from, to) : []) : monthDays(month)), [byRange, rangeOk, from, to, month]);
  const label = byRange ? `${fmtDate(from)} – ${fmtDate(to)}` : month;
  const now = today();
  const all = useMemo(() => data.data?.staff ?? [], [data.data]);
  const depts = useMemo(() => [...new Set(all.map((r) => r.department || "—"))], [all]);
  const ql = q.trim().toLowerCase();
  const rows = all.filter(
    (r) =>
      (!propertyId || r.property_id === propertyId) &&
      (!dept || (r.department || "—") === dept) &&
      (!ql || r.name.toLowerCase().includes(ql) || r.name_lao.includes(q.trim()) || r.employee_no.toLowerCase().includes(ql)),
  );
  const groups = useMemo(() => {
    const m = new Map<string, Row[]>();
    for (const r of rows) m.set(r.department || "—", [...(m.get(r.department || "—") ?? []), r]);
    return [...m.entries()];
  }, [rows]);

  // Excel: one row per employee, "in–out" per day, totals at the end (UTF-8 with BOM so Lao opens right)
  function download() {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const head = [tr("ID", "ລະຫັດ"), tr("Name", "ຊື່"), tr("Lao name", "ຊື່ລາວ"), tr("Department", "ພະແນກ"), tr("Property", "ຣີສອດ"),
      ...days.map((d) => (byRange ? `${d.slice(8)}/${d.slice(5, 7)}` : d.slice(8))), tr("Days worked", "ມື້ເຮັດວຽກ"), tr("Leave days", "ມື້ລາ"), tr("Hours", "ຊົ່ວໂມງ"), tr("No scan out", "ບໍ່ສະແກນອອກ"), "OT"];
    const lines = [head.map(esc).join(",")];
    for (const r of rows) {
      const cells = days.map((iso) => {
        const d = r.days[iso];
        if (!d) return "";
        if (d.leave) return tr("Leave: ", "ລາ: ") + d.leave;
        return [d.in || "?", d.out || "?"].join("-") + (d.manual ? " (M)" : "");
      });
      lines.push([r.employee_no, r.name, r.name_lao, r.department, r.property, ...cells, r.totals.worked, r.totals.leave, r.totals.hours, r.totals.missing_out, r.totals.ot].map(esc).join(","));
    }
    const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = byRange ? `attendance-${from}_${to}.csv` : `attendance-${month}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  const od = open ? open.r.days[open.iso] : undefined;

  return (
    <div className="subview month-sheet">
      <SectionHead title={`${tr("Attendance", "ການເຂົ້າວຽກ")} — ${label}`}>
        <div className="no-print" style={{ display: "flex", gap: 8 }}>
          <button type="button" className="mini-btn" onClick={() => window.print()}>
            {tr("Print", "ພິມ")}
          </button>
          <button type="button" className="submit-btn" onClick={download} disabled={!rows.length}>
            {tr("Download Excel", "ດາວໂຫຼດ Excel")}
          </button>
        </div>
      </SectionHead>
      <div className="land-row no-print">
        <Field label={tr("Period", "ຊ່ວງເວລາ")} style={{ flex: "0 0 auto" }}>
          <div className="todo-tabs" style={{ margin: 0, flexWrap: "nowrap" }}>
            <button type="button" className={!byRange ? "active" : ""} onClick={() => setByRange(false)}>
              {tr("Whole month", "ທັງເດືອນ")}
            </button>
            <button type="button" className={byRange ? "active" : ""} onClick={() => setByRange(true)}>
              {tr("Date range", "ຊ່ວງວັນທີ")}
            </button>
          </div>
        </Field>
        {!byRange ? (
          <Field label={tr("Month", "ເດືອນ")}>
            <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
          </Field>
        ) : (
          <>
            <Field label={tr("Pay period of", "ຮອບເງິນເດືອນ ເດືອນ")} hint={ppError || undefined}>
              <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
            </Field>
            <button type="button" className="mini-btn pp-use" onClick={() => fillPayPeriod(month)}>
              {tr("Use this pay period →", "ໃຊ້ຮອບເງິນເດືອນນີ້ →")}
            </button>
            <Field label={tr("From", "ຈາກວັນທີ")}>
              <input type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} />
            </Field>
            <Field label={tr("To", "ຫາວັນທີ")} hint={!rangeOk ? tr("Pick at most 62 days, end on or after start.", "ເລືອກບໍ່ເກີນ 62 ມື້ ແລະ ວັນສິ້ນສຸດ ຕ້ອງບໍ່ກ່ອນວັນເລີ່ມ.") : undefined}>
              <input type="date" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} />
            </Field>
          </>
        )}
        {!mine && (
          <Field label={tr("Property", "ຣີສອດ")}>
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
              <option value="">{tr("All properties (group)", "ທຸກຣີສອດ (ທັງກຸ່ມ)")}</option>
              {props.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label={tr("Department", "ພະແນກ")}>
          <select value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="">{tr("All departments", "ທຸກພະແນກ")}</option>
            {depts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </Field>
        <Field label={tr("Search", "ຄົ້ນຫາ")} grow={2}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Name or employee ID…", "ຊື່ ຫຼື ລະຫັດພະນັກງານ…")} />
        </Field>
      </div>
      <Lede>
        {tr(
          "Each cell: first scan in / last scan out of the day. Tap a cell to see every scan. A day with no scan is not marked absent — it may be the person's rest day.",
          "ແຕ່ລະຊ່ອງ: ເວລາສະແກນເຂົ້າທຳອິດ / ສະແກນອອກສຸດທ້າຍ ຂອງມື້. ກົດຊ່ອງ ເພື່ອເບິ່ງທຸກເທື່ອທີ່ສະແກນ. ມື້ທີ່ບໍ່ມີການສະແກນ ບໍ່ໄດ້ໝາຍວ່າຂາດ — ອາດເປັນມື້ພັກຂອງຄົນນັ້ນ.",
        )}
      </Lede>
      <div className="month-legend">
        <span><i className="mc ok" />{tr("Scanned in and out", "ສະແກນເຂົ້າ ແລະ ອອກ")}</span>
        <span><i className="mc noout" />{tr("No scan out", "ບໍ່ສະແກນອອກ")}</span>
        <span><i className="mc leave" />{tr("Approved leave", "ລາພັກ (ອະນຸມັດແລ້ວ)")}</span>
        <span><i className="mc manual-dot" />{tr("Entered by hand", "ປ້ອນເອງ")}</span>
        <span><i className="mc off" />{tr("Not employed yet / left", "ຍັງບໍ່ເຂົ້າວຽກ / ອອກແລ້ວ")}</span>
      </div>

      <DataState loading={data.isLoading} error={data.error}>
        {rows.length === 0 && <p className="empty">{tr("No employees match.", "ບໍ່ພົບພະນັກງານ.")}</p>}
        {rows.length > 0 && (
          <div className="month-wrap card">
            <table className="month-table">
              <thead>
                <tr>
                  <th className="mt-name">{tr("Employee", "ພະນັກງານ")}</th>
                  {days.map((iso) => {
                    const w = weekday(iso);
                    return (
                      <th key={iso} className={`mt-day${w === 0 ? " sun" : ""}${iso === now ? " today" : ""}`}>
                        <b>{Number(iso.slice(8))}</b>
                        {byRange && (iso === days[0] || iso.endsWith("-01")) && <em>{iso.slice(5, 7)}/{iso.slice(2, 4)}</em>}
                        <span>{tr(DOW_EN[w], DOW_LO[w])}</span>
                      </th>
                    );
                  })}
                  <th className="mt-tot">{tr("Days", "ມື້ວຽກ")}</th>
                  <th className="mt-tot">{tr("Leave", "ລາ")}</th>
                  <th className="mt-tot">{tr("Hours", "ຊົ່ວໂມງ")}</th>
                  <th className="mt-tot">{tr("No out", "ບໍ່ອອກ")}</th>
                  <th className="mt-tot">OT</th>
                </tr>
              </thead>
              <tbody>
                {groups.map(([g, list]) => [
                  <tr key={"g" + g} className="mt-group">
                    <td className="mt-name">{g}</td>
                    <td colSpan={days.length + 5}>{tr(`${list.length} people`, `${list.length} ຄົນ`)}</td>
                  </tr>,
                  ...list.map((r) => (
                    <tr key={r.user_id}>
                      <td className="mt-name">
                        <span className="person">
                          <Avatar name={r.name} url={r.photo} size={28} />
                          <span>
                            <b>{r.name}</b>
                            <small>
                              {r.employee_no || "—"}
                              {r.position ? " · " + r.position : ""}
                            </small>
                          </span>
                        </span>
                      </td>
                      {days.map((iso) => {
                        const d = r.days[iso];
                        const k = cellKind(r, iso, d, now);
                        const clickable = !!d && k !== "off";
                        return (
                          <td
                            key={iso}
                            className={`mc-cell ${k}${weekday(iso) === 0 ? " sun" : ""}${iso === now ? " today" : ""}`}
                            onClick={clickable ? () => setOpen({ r, iso }) : undefined}
                            title={d?.note || undefined}
                          >
                            {k === "leave" && <span className="mc-leave">{tr("Leave", "ລາ")}</span>}
                            {(k === "ok" || k === "noout") && (
                              <>
                                <span>{d?.in || "–"}</span>
                                <span>{d?.out || "–"}</span>
                                {d?.manual && <i className="mc-manual" />}
                              </>
                            )}
                          </td>
                        );
                      })}
                      <td className="mt-tot">{r.totals.worked}</td>
                      <td className="mt-tot">{r.totals.leave || ""}</td>
                      <td className="mt-tot">{r.totals.hours || ""}</td>
                      <td className={`mt-tot${r.totals.missing_out ? " warn" : ""}`}>{r.totals.missing_out || ""}</td>
                      <td className="mt-tot">{r.totals.ot || ""}</td>
                    </tr>
                  )),
                ])}
              </tbody>
            </table>
          </div>
        )}
      </DataState>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? `${open.r.name} — ${fmtDate(open.iso)}` : ""}>
        {open && od && (
          <div className="month-detail">
            {od.leave && (
              <p>
                <span className="tag-pending">{tr("Approved leave", "ລາພັກ")}: {od.leave}</span>
              </p>
            )}
            <div className="stat-row">
              <span>{tr("First scan in", "ສະແກນເຂົ້າ")}</span>
              <b>{od.in || "—"}</b>
            </div>
            <div className="stat-row">
              <span>{tr("Last scan out", "ສະແກນອອກ")}</span>
              <b>{od.out || "—"}</b>
            </div>
            <div className="stat-row">
              <span>{tr("Hours", "ຊົ່ວໂມງ")}</span>
              <b>{od.hours || "—"}</b>
            </div>
            {!!od.ot && (
              <div className="stat-row">
                <span>OT</span>
                <b>{od.ot}</b>
              </div>
            )}
            <h4 style={{ margin: "14px 0 8px" }}>{tr("Every scan of the day", "ທຸກເທື່ອທີ່ສະແກນໃນມື້")}</h4>
            {od.punches?.length ? (
              <div className="punch-list">
                {od.punches.map((p, i) => (
                  <span key={i} className="mono">
                    {p}
                  </span>
                ))}
              </div>
            ) : (
              <p className="empty">{od.manual ? tr("Entered by hand — no scan.", "ປ້ອນເອງ — ບໍ່ມີການສະແກນ.") : tr("No scan recorded.", "ບໍ່ມີການສະແກນ.")}</p>
            )}
            {od.note && <p className="hint">{od.note}</p>}
            <p style={{ marginTop: 14 }}>
              <Link href={`/hr/attendance?date=${open.iso}`} className="mini-btn">
                {tr("Open this day (scan photos) →", "ເປີດມື້ນີ້ (ຮູບຕອນສະແກນ) →")}
              </Link>
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
