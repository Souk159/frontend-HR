"use client";

import Link from "next/link";
import { useState } from "react";
import { DataState, Lede, Table, EmptyRow } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { addDays, holds, useFoState, type Reservation } from "@/features/frontoffice/api";
import { ResModal } from "@/features/frontoffice/ui";
import { KpiCard } from "@/features/finance/components";

/** v249 fo-dash: today at the front desk — arrivals, departures, in house, rooms free for the next week. */
export default function FoDashboard() {
  const s = useFoState();
  const [open, setOpen] = useState<Reservation | null>(null);
  const st = s.data;
  const t = st?.today ?? "";
  const res = st?.reservations ?? [];
  const arrivals = res.filter((r) => r.status === "confirmed" && r.check_in <= t);
  const departures = res.filter((r) => r.status === "checked_in" && r.check_out <= t);
  const inHouse = res.filter((r) => r.status === "checked_in");
  const sellable = (st?.rooms ?? []).filter((r) => r.status !== "ooo" && r.status !== "closed");
  const freeTonight = sellable.filter((rm) => !res.some((r) => r.room_id === rm.id && holds(r, t))).length;
  const week = Array.from({ length: 7 }, (_, i) => addDays(t || "2000-01-01", i));
  const list = (rows: Reservation[], empty: string) => (
    <Table head={[tr("Guest", "ແຂກ"), tr("Room", "ຫ້ອງ"), tr("Stay", "ພັກ"), tr("Folio", "ບັນຊີ")]}>
      {rows.length === 0 && <EmptyRow cols={4}>{empty}</EmptyRow>}
      {rows.map((r) => (
        <tr key={r.id} className="row-click" onClick={() => setOpen(r)}>
          <td><b>{r.guest}</b>{r.vip && <span className="tag-ok">VIP</span>}<div className="hint">{r.res_no} · {r.source}</div></td>
          <td>{r.room_no || "—"}</td>
          <td>{fmtDate(r.check_in)} → {fmtDate(r.check_out)}</td>
          <td className="mono">{lak(r.total)}{r.paid >= r.total - 0.5 ? " ✓" : ""}</td>
        </tr>
      ))}
    </Table>
  );
  return (
    <div className="subview dash">
      <Lede>{tr("Today at the front desk — arrivals and departures, who's in house, and how many rooms are free for the next week.", "ມື້ນີ້ທີ່ພະແນກຕ້ອນຮັບ — ແຂກເຂົ້າ ແລະ ອອກ, ຜູ້ພັກຢູ່ ແລະ ຫ້ອງວ່າງ 7 ມື້ຂ້າງໜ້າ.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        {st && (
          <>
            <div className="kpi-row">
              <Link href="/front-office/checkinout" className="kpi-link"><KpiCard dark label={tr("Arrivals today", "ແຂກເຂົ້າມື້ນີ້")} value={arrivals.length} sub={tr("waiting to check in", "ລໍຖ້າເຊັກອິນ")} /></Link>
              <Link href="/front-office/checkinout" className="kpi-link"><KpiCard tone="clay" label={tr("Departures today", "ແຂກອອກມື້ນີ້")} value={departures.length} sub={tr("waiting to check out", "ລໍຖ້າເຊັກເອົາ")} /></Link>
              <Link href="/front-office/reservations?status=checked_in" className="kpi-link"><KpiCard tone="moss" label={tr("In house", "ພັກຢູ່")} value={inHouse.length} sub={tr(`${st.rooms.length} rooms`, `${st.rooms.length} ຫ້ອງ`)} /></Link>
              <Link href="/front-office/calendar" className="kpi-link"><KpiCard tone="gold" label={tr("Free tonight", "ວ່າງຄືນນີ້")} value={freeTonight} sub={tr(`of ${sellable.length} sellable`, `ຈາກ ${sellable.length} ຫ້ອງທີ່ຂາຍໄດ້`)} /></Link>
            </div>
            <div className="dash-grid">
              <div className="card">
                <h3 className="dash-h">{tr("Arrivals", "ແຂກເຂົ້າ")} <span>{arrivals.length}</span></h3>
                {list(arrivals, tr("No arrivals left today.", "ມື້ນີ້ບໍ່ມີແຂກເຂົ້າອີກ."))}
              </div>
              <div className="card">
                <h3 className="dash-h">{tr("Departures", "ແຂກອອກ")} <span>{departures.length}</span></h3>
                {list(departures, tr("No departures left today.", "ມື້ນີ້ບໍ່ມີແຂກອອກອີກ."))}
              </div>
            </div>
            <div className="card" style={{ marginTop: 16 }}>
              <h3 className="dash-h">{tr("Rooms free — next 7 nights", "ຫ້ອງວ່າງ — 7 ຄືນຂ້າງໜ້າ")}</h3>
              <div className="table-scroll">
                <Table head={[tr("Room type", "ປະເພດຫ້ອງ"), ...week.map((d) => fmtDate(d))]}>
                  {st.types.length === 0 && <EmptyRow cols={8}>{tr("No room types yet — add them in Room setup.", "ຍັງບໍ່ມີປະເພດຫ້ອງ — ເພີ່ມໃນ ຕັ້ງຄ່າຫ້ອງ.")}</EmptyRow>}
                  {st.types.map((ty) => {
                    const rooms = sellable.filter((r) => r.room_type_id === ty.id);
                    return (
                      <tr key={ty.id}>
                        <td><b>{ty.name}</b></td>
                        {week.map((d) => {
                          const free = rooms.filter((rm) => !res.some((r) => r.room_id === rm.id && holds(r, d))).length;
                          return <td key={d} className={`mono ${free === 0 ? "c-clay bold" : ""}`}>{free}/{rooms.length}</td>;
                        })}
                      </tr>
                    );
                  })}
                </Table>
              </div>
            </div>
            <div className="card" style={{ marginTop: 16 }}>
              <h3 className="dash-h">{tr("In house", "ພັກຢູ່")} <span>{inHouse.length}</span></h3>
              {list(inHouse, tr("Nobody is in house.", "ບໍ່ມີແຂກພັກຢູ່."))}
            </div>
            <ResModal st={st} res={open} onClose={() => setOpen(null)} />
          </>
        )}
      </DataState>
    </div>
  );
}
