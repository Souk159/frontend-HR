"use client";

import Link from "next/link";
import { DataState, EmptyRow, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { useFoState, useResAction, type Reservation } from "@/features/frontoffice/api";

/** v249 fo-checkinout: today's arrivals and departures. Checking out turns the room Dirty; the folio must be settled first. */
export default function FoCheckInOut() {
  const s = useFoState();
  const act = useResAction();
  const dlg = useDialogs();
  const t = s.data?.today ?? "";
  const res = s.data?.reservations ?? [];
  const arrivals = res.filter((r) => r.status === "confirmed" && r.check_in <= t);
  const departures = res.filter((r) => r.status === "checked_in" && r.check_out <= t);
  async function run(r: Reservation, action: "checkin" | "checkout") {
    try {
      await act.mutateAsync({ id: r.id, action });
      dlg.success(action === "checkin" ? tr("Checked in", "ເຊັກອິນແລ້ວ") : tr("Checked out — room is now Dirty", "ເຊັກເອົາແລ້ວ — ຫ້ອງເປັນ ຕ້ອງທຳຄວາມສະອາດ"), `${r.guest} · ${r.room_no}`);
    } catch (e) {
      dlg.error(tr("Could not do that", "ເຮັດບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="subview">
      <Lede>{tr("Today's arrivals and departures. Checking out turns the room Dirty for Housekeeping; a guest can only leave once the folio is paid or billed to a company.", "ແຂກເຂົ້າ ແລະ ອອກມື້ນີ້. ເຊັກເອົາແລ້ວ ຫ້ອງຈະເປັນ ຕ້ອງທຳຄວາມສະອາດ; ແຂກອອກໄດ້ເມື່ອຈ່າຍບັນຊີແລ້ວ ຫຼື ອອກບິນບໍລິສັດ.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        <div className="card">
          <h3 className="dash-h">{tr("Arrivals", "ແຂກເຂົ້າ")} <span>{arrivals.length}</span></h3>
          <Table head={[tr("Guest", "ແຂກ"), tr("Room", "ຫ້ອງ"), tr("Stay", "ພັກ"), ""]}>
            {arrivals.length === 0 && <EmptyRow cols={4}>{tr("No arrivals waiting.", "ບໍ່ມີແຂກລໍຖ້າເຊັກອິນ.")}</EmptyRow>}
            {arrivals.map((r) => (
              <tr key={r.id}>
                <td><b>{r.guest}</b><div className="hint">{r.res_no} · {r.adults}+{r.children}</div></td>
                <td>{r.room_no || "—"}</td>
                <td>{fmtDate(r.check_in)} → {fmtDate(r.check_out)}</td>
                <td style={{ textAlign: "right" }}>
                  <button type="button" className="mini-btn primary" disabled={act.isPending} onClick={() => run(r, "checkin")}>{tr("🔑 Check in", "🔑 ເຊັກອິນ")}</button>
                </td>
              </tr>
            ))}
          </Table>
        </div>
        <div className="card">
          <h3 className="dash-h">{tr("Departures", "ແຂກອອກ")} <span>{departures.length}</span></h3>
          <Table head={[tr("Guest", "ແຂກ"), tr("Room", "ຫ້ອງ"), tr("Folio", "ບັນຊີແຂກ"), ""]}>
            {departures.length === 0 && <EmptyRow cols={4}>{tr("No departures waiting.", "ບໍ່ມີແຂກລໍຖ້າເຊັກເອົາ.")}</EmptyRow>}
            {departures.map((r) => {
              const left = Math.round(r.total - r.paid);
              return (
                <tr key={r.id}>
                  <td><b>{r.guest}</b><div className="hint">{r.res_no}</div></td>
                  <td>{r.room_no}</td>
                  <td className="mono">{lak(r.total)}{left > 0 ? <div className="hint c-clay">{tr(`${lak(left)} to settle`, `ຄ້າງ ${lak(left)}`)}</div> : " ✓"}</td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    {left > 0 ? (
                      <Link href={`/front-office/folio?res=${r.id}`} className="mini-btn">{tr("🧾 Settle folio", "🧾 ຊຳລະບັນຊີ")}</Link>
                    ) : (
                      <button type="button" className="mini-btn primary" disabled={act.isPending} onClick={() => run(r, "checkout")}>{tr("Check out", "ເຊັກເອົາ")}</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        </div>
      </DataState>
    </div>
  );
}
