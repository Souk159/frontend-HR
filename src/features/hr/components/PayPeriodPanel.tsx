"use client";

import { useState } from "react";
import { Field, Modal, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, fmtMonth } from "@/lib/format";
import { usePayPeriod, useResetPayPeriod, useSavePayPeriod, useSavePayStartDay } from "@/features/hr/api";

const addDays = (iso: string, n: number) => new Date(Date.parse(iso + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

/** "Pay period: 26 Nov → 25 Dec (30 days) [Change]" above the payroll, and the dialog to change it. */
export function PayPeriodPanel({ month }: { month: string }) {
  const info = usePayPeriod(month);
  const [open, setOpen] = useState(false);
  const p = info.data?.period;
  if (!p) return null;
  return (
    <div className="pay-period">
      <span className="pp-label">{tr("Pay period", "ຮອບເງິນເດືອນ")}</span>
      <b>
        {fmtDate(p.start)} → {fmtDate(p.end)}
      </b>
      <span className="pp-days">{tr(`${p.days} days`, `${p.days} ມື້`)}</span>
      {p.saved && <span className="tag-pending">{tr("set for this month", "ຕັ້ງສະເພາະເດືອນນີ້")}</span>}
      <button type="button" className="mini-btn" onClick={() => setOpen(true)}>
        {tr("Change", "ປ່ຽນຮອບ")}
      </button>
      {open && info.data && <PayPeriodDialog key={month + p.start + p.end} month={month} info={info.data} onClose={() => setOpen(false)} />}
    </div>
  );
}

function PayPeriodDialog({ month, info, onClose }: { month: string; info: NonNullable<ReturnType<typeof usePayPeriod>["data"]>; onClose: () => void }) {
  const dialogs = useDialogs();
  const save = useSavePayPeriod();
  const reset = useResetPayPeriod();
  const saveDay = useSavePayStartDay();
  const [start, setStart] = useState(info.period.start);
  const [end, setEnd] = useState(info.period.end);
  const [day, setDay] = useState(info.start_day);
  const days = start && end && end >= start ? Math.round((Date.parse(end) - Date.parse(start)) / 864e5) + 1 : 0;
  const minStart = addDays(info.prev.end, 1);
  const busy = save.isPending || reset.isPending || saveDay.isPending;

  async function run(fn: () => Promise<unknown>, done: string) {
    try {
      await fn();
      dialogs.success(done);
      onClose();
    } catch (err) {
      dialogs.error(tr("Could not save", "ບັນທຶກບໍ່ສຳເລັດ"), err);
    }
  }

  return (
    <Modal open onClose={onClose} title={tr(`Pay period — ${fmtMonth(month)} payroll`, `ຮອບເງິນເດືອນ — ເງິນເດືອນ ${fmtMonth(month)}`)} wide>
      {!info.editable && (
        <p className="form-error">
          {tr("This month's payroll is submitted or closed — its period can't change.", "ເງິນເດືອນເດືອນນີ້ ສົ່ງອະນຸມັດ ຫຼື ປິດແລ້ວ — ປ່ຽນຮອບບໍ່ໄດ້.")}
        </p>
      )}
      <h4 style={{ margin: "0 0 6px" }}>{tr("This month", "ເດືອນນີ້")}</h4>
      <p className="hint" style={{ marginTop: 0 }}>
        {tr(
          `Pays the days from → to. ${fmtMonth(info.prev.month)} ends ${fmtDate(info.prev.end)}, so this starts on ${fmtDate(minStart)} or later. The next month starts the day after this ends.`,
          `ຈ່າຍມື້ຈາກ → ຫາ. ${fmtMonth(info.prev.month)} ສິ້ນສຸດ ${fmtDate(info.prev.end)}, ສະນັ້ນເດືອນນີ້ເລີ່ມໄດ້ແຕ່ ${fmtDate(minStart)} ເປັນຕົ້ນໄປ. ເດືອນຖັດໄປ ຈະເລີ່ມມື້ຖັດຈາກມື້ສິ້ນສຸດຂອງເດືອນນີ້.`,
        )}
      </p>
      <div className="land-row" style={{ alignItems: "flex-end" }}>
        <Field label={tr("From", "ຈາກວັນທີ")}>
          <input type="date" value={start} min={minStart} onChange={(e) => setStart(e.target.value)} disabled={!info.editable} />
        </Field>
        <Field label={tr("To", "ຫາວັນທີ")}>
          <input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} disabled={!info.editable} />
        </Field>
        <div style={{ paddingBottom: 12, fontWeight: 700 }}>{days ? tr(`${days} days`, `${days} ມື້`) : "—"}</div>
      </div>
      <div className="modal-actions">
        <button type="button" className="submit-btn" disabled={!info.editable || busy || !days} onClick={() => run(() => save.mutateAsync({ month, start, end }), tr("Pay period saved", "ບັນທຶກຮອບແລ້ວ"))}>
          {tr("Save for this month", "ບັນທຶກສຳລັບເດືອນນີ້")}
        </button>
        {info.period.saved && (
          <button type="button" className="mini-btn" disabled={!info.editable || busy} onClick={() => run(() => reset.mutateAsync(month), tr("Back to the usual period", "ກັບໄປໃຊ້ຮອບປົກກະຕິແລ້ວ"))}>
            {tr("Use the usual period", "ໃຊ້ຮອບປົກກະຕິ")}
          </button>
        )}
      </div>

      <h4 style={{ margin: "22px 0 6px" }}>{tr("Usual start day (every month)", "ວັນເລີ່ມຮອບປົກກະຕິ (ທຸກເດືອນ)")}</h4>
      <p className="hint" style={{ marginTop: 0 }}>
        {tr(
          "1 = the 1st to the last day of the month. 26 = the 26th of the month before to the 25th (e.g. December pays 26 Nov → 25 Dec). Closed months keep the days they paid.",
          "1 = ວັນທີ 1 ຫາ ທ້າຍເດືອນ. 26 = ວັນທີ 26 ເດືອນກ່ອນ ຫາ 25 ເດືອນນີ້ (ເຊັ່ນ ເງິນເດືອນ 12 ຈ່າຍ 26/11 → 25/12). ເດືອນທີ່ປິດແລ້ວ ບໍ່ປ່ຽນ.",
        )}
      </p>
      <div className="land-row" style={{ alignItems: "flex-end" }}>
        <Field label={tr("Start day", "ວັນເລີ່ມ")}>
          <select value={day} onChange={(e) => setDay(Number(e.target.value))}>
            {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {d === 1 ? tr("1 (calendar month)", "1 (ຕາມເດືອນ)") : d}
              </option>
            ))}
          </select>
        </Field>
        <button type="button" className="mini-btn" style={{ marginBottom: 12 }} disabled={busy || day === info.start_day} onClick={() => run(() => saveDay.mutateAsync(day), tr("Start day saved", "ບັນທຶກວັນເລີ່ມແລ້ວ"))}>
          {tr("Save start day", "ບັນທຶກວັນເລີ່ມ")}
        </button>
      </div>
    </Modal>
  );
}
