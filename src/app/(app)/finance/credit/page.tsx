"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak, money, today } from "@/lib/format";
import { useCredit, useSaveCompany, useSettleCredit, type CreditCompany } from "@/features/finance/api";
import { KpiCard, Tabs } from "@/features/finance/components";

type Tab = "owed" | "profiles";

/** v249 Credit & companies: companies that pay later — from the hotel and from the restaurant / shop tills. */
export default function CreditPage() {
  const c = useCredit();
  const [tab, setTab] = useState<Tab>("owed");
  const [src, setSrc] = useState<"" | "pms" | "pos">("");
  const [paying, setPaying] = useState<CreditCompany | null>(null);
  const [editing, setEditing] = useState<CreditCompany | "new" | null>(null);
  const all = c.data ?? [];
  const owing = all
    .map((co) => {
      const bills = co.bills.filter((b) => !src || b.source === src);
      return { ...co, bills, owed: bills.reduce((s, b) => s + b.amount, 0) };
    })
    .filter((co) => co.bills.length > 0)
    .sort((a, b) => Number(b.overdue) - Number(a.overdue) || b.owed - a.owed);
  const sum = (l: typeof owing) => l.reduce((s, co) => s + co.owed, 0);

  return (
    <div className="subview">
      <Lede>
        {tr(
          'Companies that pay later. A bill lands here whenever "credit to company" is used — at the hotel front desk or at a restaurant / shop till. Past its payment terms counts as overdue.',
          'ບໍລິສັດທີ່ຈ່າຍພາຍຫຼັງ. ບິນຈະມາຢູ່ນີ້ທຸກຄັ້ງທີ່ໃຊ້ "ສິນເຊື່ອບໍລິສັດ" — ຢູ່ພະແນກຕ້ອນຮັບ ຫຼື ເຄື່ອງຂາຍຮ້ານອາຫານ / ຮ້ານຄ້າ. ເກີນກຳນົດຈ່າຍ = ຄ້າງຊຳລະ.',
        )}
      </Lede>
      <Tabs<Tab> value={tab} onChange={setTab} items={[["owed", tr("Who owes us", "ໃຜຕິດໜີ້ເຮົາ")], ["profiles", tr("Company profiles", "ຂໍ້ມູນບໍລິສັດ")]]} />
      <DataState loading={c.isLoading} error={c.error}>
        {tab === "owed" ? (
          <>
            <div className="land-row">
              <Field label={tr("From", "ຈາກ")} style={{ flex: "0 0 auto" }}>
                <div className="todo-tabs" style={{ margin: 0, flexWrap: "nowrap" }}>
                  {([["", tr("All", "ທັງໝົດ")], ["pms", tr("Hotel", "ໂຮງແຮມ")], ["pos", tr("Restaurant / shop", "ຮ້ານອາຫານ / ຮ້ານຄ້າ")]] as const).map(([v, l]) => (
                    <button key={v} type="button" className={src === v ? "active" : ""} onClick={() => setSrc(v)}>{l}</button>
                  ))}
                </div>
              </Field>
            </div>
            <div className="kpi-row" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
              <KpiCard dark label={tr("Total owed", "ໜີ້ທັງໝົດ")} value={lak(sum(owing))} sub={tr(`${owing.length} companies`, `${owing.length} ບໍລິສັດ`)} />
              <KpiCard tone="clay" label={tr("Past terms", "ເກີນກຳນົດ")} value={lak(sum(owing.filter((x) => x.overdue)))} sub={tr(`${owing.filter((x) => x.overdue).length} companies`, `${owing.filter((x) => x.overdue).length} ບໍລິສັດ`)} />
              <KpiCard tone="moss" label={tr("Within terms", "ຍັງບໍ່ເກີນກຳນົດ")} value={lak(sum(owing.filter((x) => !x.overdue)))} />
            </div>
            <Table head={[tr("Company", "ບໍລິສັດ"), tr("Oldest bill", "ບິນເກົ່າສຸດ"), tr("Bills", "ບິນ"), tr("Owed", "ຍອດໜີ້"), tr("Days unpaid", "ຄ້າງມາ"), tr("Status", "ສະຖານະ"), ""]}>
              {owing.length === 0 && <EmptyRow cols={7}>{tr("No company owes anything.", "ບໍ່ມີບໍລິສັດໃດຕິດໜີ້.")}</EmptyRow>}
              {owing.map((co) => (
                <tr key={co.name}>
                  <td>
                    <b>{co.name}</b>
                    <div className="hint">{[co.contact, co.phone].filter(Boolean).join(" · ")}</div>
                  </td>
                  <td>{fmtDate(co.oldest)}</td>
                  <td className="mono">{co.bills.length}</td>
                  <td className="mono">{lak(co.owed)}</td>
                  <td style={{ minWidth: 150 }}>
                    <div className={`fin-bar${co.overdue ? " over" : co.days > co.terms_days * 0.7 ? " near" : ""}`}>
                      <i style={{ width: `${Math.min(100, (co.days / Math.max(1, co.terms_days)) * 100)}%` }} />
                    </div>
                    <span className="hint">{tr(`${co.days} of ${co.terms_days} days`, `${co.days} / ${co.terms_days} ມື້`)}</span>
                  </td>
                  <td>{co.overdue ? <span className="tag-low">{tr("Overdue", "ເກີນກຳນົດ")}</span> : <span className="tag-ok">{tr("Within terms", "ບໍ່ເກີນກຳນົດ")}</span>}</td>
                  <td style={{ textAlign: "right" }}>
                    <button type="button" className="submit-btn" onClick={() => setPaying(co)}>{tr("Record payment", "ບັນທຶກການຈ່າຍ")}</button>
                  </td>
                </tr>
              ))}
            </Table>
          </>
        ) : (
          <>
            <div className="land-row" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="submit-btn" onClick={() => setEditing("new")}>+ {tr("Company", "ບໍລິສັດ")}</button>
            </div>
            <Table head={[tr("Company", "ບໍລິສັດ"), tr("Contact", "ຜູ້ຕິດຕໍ່"), tr("Address", "ທີ່ຢູ່"), tr("Payment terms", "ກຳນົດຈ່າຍ"), tr("Owed now", "ໜີ້ປັດຈຸບັນ"), ""]}>
              {all.filter((co) => co.id).length === 0 && <EmptyRow cols={6}>{tr("No company yet.", "ຍັງບໍ່ມີບໍລິສັດ.")}</EmptyRow>}
              {all.filter((co) => co.id).map((co) => (
                <tr key={co.id!}>
                  <td><b>{co.name}</b></td>
                  <td>{[co.contact, co.phone].filter(Boolean).join(" · ") || "—"}</td>
                  <td>{co.address || "—"}</td>
                  <td className="mono">{tr(`${co.terms_days} days`, `${co.terms_days} ມື້`)}</td>
                  <td className="mono">{lak(co.owed)}</td>
                  <td style={{ textAlign: "right" }}>
                    <button type="button" className="mini-btn" onClick={() => setEditing(co)}>{tr("Edit", "ແກ້ໄຂ")}</button>
                  </td>
                </tr>
              ))}
            </Table>
            <p className="hint">{tr("The same company list the Front Office and the tills use.", "ລາຍຊື່ບໍລິສັດດຽວກັນກັບທີ່ພະແນກຕ້ອນຮັບ ແລະ ເຄື່ອງຂາຍໃຊ້.")}</p>
          </>
        )}
      </DataState>
      <Modal wide open={!!paying} onClose={() => setPaying(null)} title={paying?.name ?? ""}>
        {paying && <Settle key={paying.name} co={paying} onDone={() => setPaying(null)} />}
      </Modal>
      <Modal wide open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? tr("New company", "ບໍລິສັດໃໝ່") : editing ? editing.name : ""}>
        {editing && <CompanyForm key={editing === "new" ? "new" : editing.id ?? editing.name} co={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

function Settle({ co, onDone }: { co: CreditCompany; onDone: () => void }) {
  const dlg = useDialogs();
  const settle = useSettleCredit();
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const total = co.bills.filter((b) => ticked.has(b.payment_id)).reduce((s, b) => s + b.amount, 0);
  async function save() {
    try {
      const res = await settle.mutateAsync({ items: co.bills.filter((b) => ticked.has(b.payment_id)).map((b) => ({ payment_id: b.payment_id, source: b.source })), date, note });
      onDone();
      dlg.success(tr("Payment recorded", "ບັນທຶກການຈ່າຍແລ້ວ"), tr(`${lak(res.total)} received from ${co.name}.`, `ໄດ້ຮັບ ${lak(res.total)} ຈາກ ${co.name}.`));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <p className="hint" style={{ marginTop: 0 }}>{tr("Tick the bills they are paying now.", "ໝາຍບິນທີ່ເຂົາຈ່າຍຄັ້ງນີ້.")}</p>
      <div className="fin-ticks">
        {co.bills.map((b) => (
          <label key={b.payment_id}>
            <input
              type="checkbox"
              checked={ticked.has(b.payment_id)}
              onChange={(e) => {
                const n = new Set(ticked);
                if (e.target.checked) n.add(b.payment_id);
                else n.delete(b.payment_id);
                setTicked(n);
              }}
            />
            <span>
              <b className="mono">{b.ref}</b> · {b.source === "pms" ? tr("Hotel", "ໂຮງແຮມ") : tr("Restaurant / shop", "ຮ້ານອາຫານ / ຮ້ານຄ້າ")}
              <span className="hint">{fmtDate(b.date)} · {b.detail}</span>
            </span>
            <b className="mono">{b.currency !== "LAK" ? `${money(b.amount_cur, b.currency)} · ` : ""}{lak(b.amount)}</b>
          </label>
        ))}
      </div>
      <div className="land-row">
        <Field label={tr("Received on", "ວັນທີຮັບເງິນ")}><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
        <Field label={tr("Note (e.g. transfer ref.)", "ໝາຍເຫດ (ເຊັ່ນ ເລກໂອນ)")} grow={2}><input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      </div>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={() => setTicked(new Set(co.bills.map((b) => b.payment_id)))}>{tr("Tick all", "ໝາຍທັງໝົດ")}</button>
        <button type="button" className="submit-btn" disabled={!ticked.size || settle.isPending} onClick={save}>
          {tr(`Mark paid — ${lak(total)}`, `ໝາຍວ່າຈ່າຍແລ້ວ — ${lak(total)}`)}
        </button>
      </div>
    </div>
  );
}

function CompanyForm({ co, onDone }: { co: CreditCompany | null; onDone: () => void }) {
  const dlg = useDialogs();
  const save = useSaveCompany();
  const [v, setV] = useState({ name: co?.name ?? "", contact: co?.contact ?? "", phone: co?.phone ?? "", address: co?.address ?? "", terms_days: co?.terms_days ?? 30 });
  async function submit() {
    try {
      await save.mutateAsync({ id: co?.id, ...v });
      onDone();
      dlg.success(tr("Saved", "ບັນທຶກແລ້ວ"), v.name);
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <Field label={tr("Company name", "ຊື່ບໍລິສັດ")}><input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoFocus /></Field>
      <div className="land-row">
        <Field label={tr("Contact person", "ຜູ້ຕິດຕໍ່")}><input value={v.contact} onChange={(e) => setV({ ...v, contact: e.target.value })} /></Field>
        <Field label={tr("Phone / email", "ເບີໂທ / ອີເມວ")}><input value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></Field>
      </div>
      <Field label={tr("Address", "ທີ່ຢູ່")}><input value={v.address} onChange={(e) => setV({ ...v, address: e.target.value })} /></Field>
      <Field label={tr("Payment terms (days)", "ກຳນົດຈ່າຍ (ມື້)")}><input type="number" min={1} value={v.terms_days} onChange={(e) => setV({ ...v, terms_days: Number(e.target.value) || 30 })} /></Field>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
        <button type="button" className="submit-btn" disabled={!v.name.trim() || save.isPending} onClick={submit}>{tr("Save", "ບັນທຶກ")}</button>
      </div>
    </div>
  );
}
