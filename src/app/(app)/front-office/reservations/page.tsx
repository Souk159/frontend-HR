"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { nightsOf, useFoState, useReservations, type Reservation } from "@/features/frontoffice/api";
import { ResModal, ResTag, resStatusLabel } from "@/features/frontoffice/ui";

/** v249 fo-list: every booking — search, filter by status or date, open one to edit, upgrade or move it. */
function FoListInner() {
  const sp = useSearchParams();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(sp.get("status") ?? "");
  const [date, setDate] = useState("");
  const s = useFoState();
  const list = useReservations({ q: q.trim() || undefined, status: status || undefined, date: date || undefined });
  const [open, setOpen] = useState<Reservation | null>(null);
  return (
    <div className="subview">
      <Lede>{tr("Every booking. Search, filter by status or date (Check booking: every room held on one day), open one to edit, upgrade or move it.", "ທຸກການຈອງ. ຄົ້ນຫາ, ກອງຕາມສະຖານະ ຫຼື ວັນທີ (ເບິ່ງທຸກຫ້ອງໃນມື້ດຽວ), ເປີດເພື່ອແກ້, ອັບເກຣດ ຫຼື ຍ້າຍຫ້ອງ.")}</Lede>
      <div className="land-row">
        <Field label={tr("Search", "ຄົ້ນຫາ")} grow={2}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Guest, booking no. or phone", "ຊື່ແຂກ, ເລກຈອງ ຫຼື ເບີໂທ")} />
        </Field>
        <Field label={tr("Status", "ສະຖານະ")}>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{tr("All", "ທັງໝົດ")}</option>
            {(["confirmed", "checked_in", "checked_out", "cancelled"] as const).map((x) => (
              <option key={x} value={x}>{resStatusLabel(x)}</option>
            ))}
          </select>
        </Field>
        <Field label={tr("Check booking on", "ເບິ່ງການຈອງວັນທີ")}>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      <DataState loading={list.isLoading || s.isLoading} error={list.error || s.error}>
        <Table head={[tr("Booking", "ການຈອງ"), tr("Guest", "ແຂກ"), tr("Room", "ຫ້ອງ"), tr("Stay", "ພັກ"), tr("Source", "ແຫຼ່ງ"), tr("Total", "ລວມ"), tr("Status", "ສະຖານະ")]}>
          {(list.data ?? []).length === 0 && <EmptyRow cols={7}>{tr("No bookings found.", "ບໍ່ພົບການຈອງ.")}</EmptyRow>}
          {list.data?.map((r) => (
            <tr key={r.id} className="row-click" onClick={() => setOpen(r)}>
              <td className="mono">{r.res_no}</td>
              <td><b>{r.guest}</b>{r.vip && <span className="tag-ok">VIP</span>}<div className="hint">{r.phone}</div></td>
              <td>{r.room_no || "—"}</td>
              <td>{fmtDate(r.check_in)} → {fmtDate(r.check_out)}<div className="hint">{tr(`${nightsOf(r.check_in, r.check_out)} night(s)`, `${nightsOf(r.check_in, r.check_out)} ຄືນ`)}</div></td>
              <td>{r.source}{r.company && <div className="hint">{r.company}</div>}</td>
              <td className="mono">{lak(r.total)}<div className="hint">{tr("paid", "ຈ່າຍ")} {lak(r.paid)}</div></td>
              <td><ResTag status={r.status} /></td>
            </tr>
          ))}
        </Table>
      </DataState>
      {s.data && <ResModal st={s.data} res={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

export default function FoList() {
  return (
    <Suspense>
      <FoListInner />
    </Suspense>
  );
}
