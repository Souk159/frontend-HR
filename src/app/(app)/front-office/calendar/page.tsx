"use client";

import { useState } from "react";
import { DataState, Lede, Modal } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate } from "@/lib/format";
import { addDays, holds, useFoState, type Reservation } from "@/features/frontoffice/api";
import { BookingForm, ResModal } from "@/features/frontoffice/ui";

const DAYS = 14;
const dow = (iso: string) => new Date(iso + "T00:00:00Z").getUTCDay();
const dayHead = (iso: string) => {
  const d = new Date(iso + "T00:00:00Z");
  return `${[tr("Su", "ອາ"), tr("Mo", "ຈ"), tr("Tu", "ອ"), tr("We", "ພ"), tr("Th", "ພຫ"), tr("Fr", "ສ"), tr("Sa", "ສ")][d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
};

/** v249 fo-cal: free rooms per type per day; pick a type to see its rooms and bookings. Empty cell = book, booking = open. */
export default function FoCalendar() {
  const s = useFoState();
  const st = s.data;
  const [from, setFrom] = useState("");
  const start = from || st?.today || "";
  const [typeId, setType] = useState("");
  const [open, setOpen] = useState<Reservation | null>(null);
  const [book, setBook] = useState<{ room_id: string; check_in: string } | null>(null);
  const days = start ? Array.from({ length: DAYS }, (_, i) => addDays(start, i)) : [];
  const ty = typeId || st?.types[0]?.id || "";
  const rooms = (st?.rooms ?? []).filter((r) => r.room_type_id === ty);
  const live = (st?.reservations ?? []).filter((r) => r.status === "confirmed" || r.status === "checked_in");

  return (
    <div className="subview">
      <Lede>{tr("Top: how many rooms of each type are free per day. Pick a room type to see its rooms and bookings. Click an empty cell to book; click a booking to open it.", "ດ້ານເທິງ: ຫ້ອງວ່າງແຕ່ລະປະເພດຕໍ່ມື້. ເລືອກປະເພດຫ້ອງເພື່ອເບິ່ງຫ້ອງ ແລະ ການຈອງ. ກົດຊ່ອງວ່າງເພື່ອຈອງ; ກົດການຈອງເພື່ອເປີດ.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        {st && (
          <>
            <div className="land-row">
              <button type="button" className="mini-btn" onClick={() => setFrom(addDays(start, -7))}>← {tr("7 days", "7 ມື້")}</button>
              <button type="button" className="mini-btn" onClick={() => setFrom(st.today)}>{tr("Today", "ມື້ນີ້")}</button>
              <button type="button" className="mini-btn" onClick={() => setFrom(addDays(start, 7))}>{tr("7 days", "7 ມື້")} →</button>
              <input type="date" value={start} onChange={(e) => e.target.value && setFrom(e.target.value)} style={{ maxWidth: 170 }} />
            </div>
            <div className="card table-scroll">
              <table className="fo-cal">
                <thead>
                  <tr>
                    <th>{tr("Free rooms", "ຫ້ອງວ່າງ")}</th>
                    {days.map((d) => <th key={d} className={dow(d) === 0 || dow(d) === 6 ? "we" : ""}>{dayHead(d)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {st.types.map((t) => {
                    const rs = st.rooms.filter((r) => r.room_type_id === t.id && r.status !== "ooo");
                    return (
                      <tr key={t.id} className={`row-click ${t.id === ty ? "sel" : ""}`} onClick={() => setType(t.id)}>
                        <td><b>{t.name}</b></td>
                        {days.map((d) => {
                          const free = rs.filter((rm) => !live.some((r) => r.room_id === rm.id && holds(r, d))).length;
                          return <td key={d} className={`mono c ${free === 0 ? "full" : ""}`}>{free}</td>;
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="card table-scroll">
              <table className="fo-cal grid">
                <thead>
                  <tr>
                    <th>{st.types.find((t) => t.id === ty)?.name ?? tr("Rooms", "ຫ້ອງ")}</th>
                    {days.map((d) => <th key={d} className={dow(d) === 0 || dow(d) === 6 ? "we" : ""}>{dayHead(d)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rooms.length === 0 && (
                    <tr><td colSpan={DAYS + 1} className="empty">{tr("No rooms of this type yet — add them in Room setup.", "ຍັງບໍ່ມີຫ້ອງປະເພດນີ້ — ເພີ່ມໃນ ຕັ້ງຄ່າຫ້ອງ.")}</td></tr>
                  )}
                  {rooms.map((rm) => {
                    const cells: React.ReactNode[] = [];
                    for (let i = 0; i < DAYS; ) {
                      const d = days[i];
                      const r = live.find((x) => x.room_id === rm.id && holds(x, d));
                      if (r) {
                        let span = 1;
                        while (i + span < DAYS && holds(r, days[i + span])) span++;
                        cells.push(
                          <td key={d} colSpan={span} className="bk-cell">
                            <button type="button" className={`bk ${r.status}`} onClick={() => setOpen(r)} title={`${r.res_no} · ${fmtDate(r.check_in)} → ${fmtDate(r.check_out)}`}>
                              {r.vip ? "★ " : ""}{r.guest}
                            </button>
                          </td>,
                        );
                        i += span;
                      } else {
                        const closed = rm.status === "ooo" || (rm.status === "closed" && rm.closed_until && d < rm.closed_until);
                        cells.push(
                          <td key={d} className={closed ? "closed" : "free"} onClick={closed || d < st.today ? undefined : () => setBook({ room_id: rm.id, check_in: d })} />,
                        );
                        i++;
                      }
                    }
                    return (
                      <tr key={rm.id}>
                        <td><b>{rm.room_no}</b></td>
                        {cells}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <ResModal st={st} res={open} onClose={() => setOpen(null)} />
            <Modal open={!!book} onClose={() => setBook(null)} title={tr("New reservation", "ຈອງໃໝ່")} wide>
              {book && <BookingForm st={st} initial={book} onDone={() => setBook(null)} />}
            </Modal>
          </>
        )}
      </DataState>
    </div>
  );
}
