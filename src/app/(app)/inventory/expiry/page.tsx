"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { useExpiry, useExpiryAction, useInvStaff, useReportDamage, useStock, useWriteoffs, type ExpiryRow } from "@/features/inventory/api";
import { OutletSelect, qty } from "@/features/inventory/components";
import { Tabs } from "@/features/finance/components";

type Tab = "check" | "damage" | "cost" | "staff";

/** v249 Expired & damaged: expiry check, damage reports, write-off cost, and food given to staff instead of thrown away. */
export default function ExpiryPage() {
  const [tab, setTab] = useState<Tab>("check");
  return (
    <div className="subview">
      <Lede>{tr("Stock that is expiring or expired, damage reports, and what it all costs. Almost-expired food can be given to staff instead of thrown away.", "ສະຕັອກທີ່ໃກ້ໝົດອາຍຸ ຫຼື ໝົດແລ້ວ, ການລາຍງານເສຍຫາຍ ແລະ ມູນຄ່າ. ອາຫານໃກ້ໝົດອາຍຸ ໃຫ້ພະນັກງານແທນການຖິ້ມໄດ້.")}</Lede>
      <Tabs<Tab> value={tab} onChange={setTab} items={[["check", tr("Expiry check", "ກວດວັນໝົດອາຍຸ")], ["damage", tr("Report damage", "ລາຍງານເສຍຫາຍ")], ["cost", tr("Write-off cost", "ມູນຄ່າທີ່ຕັດອອກ")], ["staff", tr("Given to staff", "ໃຫ້ພະນັກງານ")]]} />
      {tab === "check" && <Check />}
      {tab === "damage" && <Damage />}
      {tab === "cost" && <Log kind="loss" />}
      {tab === "staff" && <Log kind="staff" />}
    </div>
  );
}

function Check() {
  const [months, setMonths] = useState(1);
  const list = useExpiry(months);
  const act = useExpiryAction();
  const dlg = useDialogs();
  const [giving, setGiving] = useState<ExpiryRow | null>(null);
  async function writeoff(r: ExpiryRow) {
    if (!window.confirm(tr(`Write off ${qty(r.qty)} ${r.unit} of ${r.name} at ${r.outlet}? Its cost (${lak(r.value)}) goes to the Accountant.`, `ຕັດ ${r.name} ${qty(r.qty)} ${r.unit} ຢູ່ ${r.outlet} ອອກ? ມູນຄ່າ (${lak(r.value)}) ສົ່ງໃຫ້ບັນຊີ.`))) return;
    try {
      await act.mutateAsync({ id: r.id, action: "writeoff", qty: r.qty });
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <>
      <div className="land-row">
        <Field label={tr("“Almost expired” window", "ໄລຍະ “ໃກ້ໝົດອາຍຸ”")}>
          <select value={months} onChange={(e) => setMonths(Number(e.target.value))}>
            {[1, 2, 3, 6].map((m) => <option key={m} value={m}>{tr(`${m} month(s)`, `${m} ເດືອນ`)}</option>)}
          </select>
        </Field>
      </div>
      <DataState loading={list.isLoading} error={list.error}>
        <Table head={[tr("Item", "ສິນຄ້າ"), tr("Outlet", "ຈຸດ"), tr("Qty", "ຈຳນວນ"), tr("Expiry date", "ວັນໝົດອາຍຸ"), tr("Status", "ສະຖານະ"), tr("Value", "ມູນຄ່າ"), ""]}>
          {(list.data ?? []).length === 0 && <EmptyRow cols={7}>{tr("Nothing expiring in this window.", "ບໍ່ມີສິນຄ້າໃກ້ໝົດອາຍຸ.")}</EmptyRow>}
          {(list.data ?? []).map((r) => (
            <tr key={r.id}>
              <td><b>{r.name}</b></td>
              <td>{r.outlet}</td>
              <td className="mono">{qty(r.qty)} {r.unit}</td>
              <td>{fmtDate(r.expiry_date)}</td>
              <td>{r.days_left < 0 ? <span className="tag-low">{tr("Expired", "ໝົດອາຍຸແລ້ວ")}</span> : <span className="tag-pending">{tr(`Expires in ${r.days_left} days`, `ອີກ ${r.days_left} ມື້`)}</span>}</td>
              <td className="mono">{lak(r.value)}</td>
              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                <button type="button" className="mini-btn" onClick={() => setGiving(r)}>{tr("Give to staff", "ໃຫ້ພະນັກງານ")}</button>
                <button type="button" className="mini-btn flag" onClick={() => writeoff(r)}>{tr("Write off", "ຕັດອອກ")}</button>
              </td>
            </tr>
          ))}
        </Table>
      </DataState>
      <Modal wide open={!!giving} onClose={() => setGiving(null)} title={giving ? tr(`Give ${giving.name} to staff`, `ໃຫ້ ${giving.name} ແກ່ພະນັກງານ`) : ""}>
        {giving && <Give key={giving.id} r={giving} onDone={() => setGiving(null)} />}
      </Modal>
    </>
  );
}

function Give({ r, onDone }: { r: ExpiryRow; onDone: () => void }) {
  const staff = useInvStaff();
  const act = useExpiryAction();
  const dlg = useDialogs();
  const [who, setWho] = useState("");
  const [n, setN] = useState(String(r.qty));
  async function save() {
    try {
      await act.mutateAsync({ id: r.id, action: "staff", qty: Number(n), staff_id: who });
      onDone();
      dlg.success(tr("Recorded as a staff benefit", "ບັນທຶກເປັນສະຫວັດດີການພະນັກງານແລ້ວ"), r.name);
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <p className="hint" style={{ marginTop: 0 }}>{tr("Recorded as a staff benefit instead of waste.", "ບັນທຶກເປັນສະຫວັດດີການພະນັກງານ ແທນການຖິ້ມ.")}</p>
      <div className="land-row">
        <Field label={tr("Employee", "ພະນັກງານ")} grow={2}>
          <select value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="">{tr("— pick —", "— ເລືອກ —")}</option>
            {(staff.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label={tr("Quantity", "ຈຳນວນ")}><input type="number" min={0} max={r.qty} value={n} onChange={(e) => setN(e.target.value)} /></Field>
      </div>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
        <button type="button" className="submit-btn" disabled={!who || !(Number(n) > 0) || act.isPending} onClick={save}>{tr("Give", "ໃຫ້")}</button>
      </div>
    </div>
  );
}

function Damage() {
  const [outlet, setOutlet] = useState("");
  const stock = useStock(outlet || undefined);
  const report = useReportDamage();
  const dlg = useDialogs();
  const [item, setItem] = useState("");
  const [n, setN] = useState("");
  const [reason, setReason] = useState("damaged");
  const [note, setNote] = useState("");
  const here = (stock.data ?? []).filter((r) => r.outlet_id === outlet && r.qty > 0);
  const sel = here.find((r) => r.item_id === item);
  async function save() {
    try {
      const res = await report.mutateAsync({ item_id: item, outlet_id: outlet, qty: Number(n), reason, note });
      setN("");
      setNote("");
      setItem("");
      dlg.success(tr("Reported", "ລາຍງານແລ້ວ"), tr(`Taken off stock. Its cost (${lak(res.value)}) waits on Send cost to Accountant.`, `ອອກຈາກສະຕັອກແລ້ວ. ມູນຄ່າ (${lak(res.value)}) ລໍຖ້າສົ່ງໃຫ້ບັນຊີ.`));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="dash-grid">
      <div className="card">
        <h3 className="dash-h">{tr("Report damaged / expired", "ລາຍງານເສຍຫາຍ / ໝົດອາຍຸ")}</h3>
        <div className="land-row">
          <Field label={tr("Outlet", "ຈຸດ")} grow={2}><OutletSelect value={outlet} onChange={(v) => { setOutlet(v); setItem(""); }} /></Field>
          <Field label={tr("Item", "ສິນຄ້າ")} grow={2}>
            <select value={item} onChange={(e) => setItem(e.target.value)} disabled={!outlet}>
              <option value="">{tr("— pick —", "— ເລືອກ —")}</option>
              {here.map((r) => <option key={r.item_id} value={r.item_id}>{r.name} — {qty(r.qty)} {r.unit}</option>)}
            </select>
          </Field>
        </div>
        <div className="land-row">
          <Field label={tr("Quantity", "ຈຳນວນ")}><input type="number" min={0} value={n} onChange={(e) => setN(e.target.value)} /></Field>
          <Field label={tr("Reason", "ເຫດຜົນ")}>
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="damaged">{tr("Damaged", "ເສຍຫາຍ")}</option>
              <option value="expired">{tr("Expired", "ໝົດອາຍຸ")}</option>
            </select>
          </Field>
          <Field label={tr("What happened", "ເກີດຫຍັງຂຶ້ນ")} grow={2}><input value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr("e.g. Broken in delivery", "ເຊັ່ນ ແຕກຕອນຂົນສົ່ງ")} /></Field>
        </div>
        {sel && Number(n) > 0 && <p className="hint">{tr(`Cost written off: ${lak(Number(n) * sel.unit_cost)}`, `ມູນຄ່າທີ່ຕັດອອກ: ${lak(Number(n) * sel.unit_cost)}`)}</p>}
        <div className="modal-actions">
          <button type="button" className="submit-btn" disabled={!sel || !(Number(n) > 0) || Number(n) > sel.qty || report.isPending} onClick={save}>{tr("Report and take off stock", "ລາຍງານ ແລະ ຕັດອອກຈາກສະຕັອກ")}</button>
        </div>
      </div>
      <div className="card"><h3 className="dash-h">{tr("Latest write-offs", "ການຕັດອອກລ່າສຸດ")}</h3><Log kind="loss" compact /></div>
    </div>
  );
}

function Log({ kind, compact }: { kind: "loss" | "staff"; compact?: boolean }) {
  const list = useWriteoffs(kind);
  const rows = (list.data ?? []).slice(0, compact ? 6 : 500);
  return (
    <DataState loading={list.isLoading} error={list.error}>
      <Table head={compact ? [tr("Item", "ສິນຄ້າ"), tr("Value", "ມູນຄ່າ")] : [tr("Date", "ວັນທີ"), kind === "staff" ? tr("Employee", "ພະນັກງານ") : tr("Reason", "ເຫດຜົນ"), tr("Item", "ສິນຄ້າ"), tr("Outlet", "ຈຸດ"), tr("Qty", "ຈຳນວນ"), tr("Value", "ມູນຄ່າ"), tr("By", "ໂດຍ")]}>
        {rows.length === 0 && <EmptyRow cols={compact ? 2 : 7}>{tr("Nothing yet.", "ຍັງບໍ່ມີ.")}</EmptyRow>}
        {rows.map((w) =>
          compact ? (
            <tr key={w.id}><td>{w.name} × {qty(w.qty)}<div className="hint">{fmtDate(w.date)} · {w.outlet}</div></td><td className="mono">{lak(w.value)}</td></tr>
          ) : (
            <tr key={w.id}>
              <td>{fmtDate(w.date)}</td>
              <td>{kind === "staff" ? w.staff : <>{w.kind === "expired" ? tr("Expired", "ໝົດອາຍຸ") : tr("Damaged", "ເສຍຫາຍ")}{w.reason && <div className="hint">{w.reason}</div>}</>}</td>
              <td><b>{w.name}</b></td><td>{w.outlet}</td><td className="mono">{qty(w.qty)} {w.unit}</td><td className="mono">{lak(w.value)}</td><td>{w.by}</td>
            </tr>
          ),
        )}
        {!compact && rows.length > 0 && <tr className="fin-total-row"><td colSpan={5}>{tr("Total", "ລວມ")}</td><td className="mono">{lak(rows.reduce((s, w) => s + w.value, 0))}</td><td /></tr>}
      </Table>
    </DataState>
  );
}
