"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak, today } from "@/lib/format";
import { addDays, nightsOf, useTrend, type TrendBooking } from "@/features/frontoffice/api";
import { ResTag } from "@/features/frontoffice/ui";

/** v249 fo-trend: bookings by the day they were made — how many, room nights and value; open a day to see them. */
export default function FoTrend() {
  const [from, setFrom] = useState(addDays(today(), -29));
  const [to, setTo] = useState(today());
  const [open, setOpen] = useState<string | null>(null);
  const t = useTrend(from, to);
  const days = new Map<string, TrendBooking[]>();
  for (const b of t.data?.bookings ?? []) days.set(b.booked_on, [...(days.get(b.booked_on) ?? []), b]);
  const list = [...days.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  const max = Math.max(1, ...list.map(([, bs]) => bs.length));
  return (
    <div className="subview">
      <Lede>{tr("Bookings by the day they were made. Open a day to see who booked.", "ການຈອງຕາມມື້ທີ່ຈອງ. ກົດມື້ ເພື່ອເບິ່ງວ່າໃຜຈອງ.")}</Lede>
      <div className="land-row">
        <Field label={tr("From", "ຈາກ")}><input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} /></Field>
        <Field label={tr("To", "ຫາ")}><input type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} /></Field>
      </div>
      <DataState loading={t.isLoading} error={t.error}>
        <Table head={[tr("Booked on", "ມື້ຈອງ"), tr("Bookings", "ການຈອງ"), tr("Room nights", "ຫ້ອງ-ຄືນ"), tr("Value", "ມູນຄ່າ"), ""]}>
          {list.length === 0 && <EmptyRow cols={5}>{tr("No bookings made in this period.", "ບໍ່ມີການຈອງໃນໄລຍະນີ້.")}</EmptyRow>}
          {list.flatMap(([d, bs]) => [
            <tr key={d} className="row-click" onClick={() => setOpen(open === d ? null : d)}>
              <td><b>{fmtDate(d)}</b></td>
              <td><span className="mono">{bs.length}</span> <span className="trend-bar" style={{ width: `${(bs.length / max) * 120}px` }} /></td>
              <td className="mono">{bs.reduce((s, b) => s + nightsOf(b.check_in, b.check_out), 0)}</td>
              <td className="mono">{lak(bs.reduce((s, b) => s + b.total, 0))}</td>
              <td style={{ textAlign: "right" }}>{open === d ? "▾" : "▸"}</td>
            </tr>,
            ...(open === d
              ? bs.map((b) => (
                  <tr key={b.id} className="row-sub">
                    <td className="hint">{b.res_no} · {b.by}</td>
                    <td>{b.guest} · {b.room_no || "—"}</td>
                    <td>{fmtDate(b.check_in)} → {fmtDate(b.check_out)}</td>
                    <td className="mono">{lak(b.total)} <span className="hint">{b.source}</span></td>
                    <td style={{ textAlign: "right" }}><ResTag status={b.status} /></td>
                  </tr>
                ))
              : []),
          ])}
        </Table>
      </DataState>
    </div>
  );
}
