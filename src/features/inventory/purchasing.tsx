"use client";

import Link from "next/link";
import { useState } from "react";
import { DataState, EmptyRow, Field, Modal, Table, photoSrc, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, fmtTime, lak, today } from "@/lib/format";
import { roleLabel } from "@/features/hr/utils";
import { KpiCard } from "@/features/finance/components";
import { useBills, useBuyItem, useCreateBill, useSignPlan, useTeamNotes, useUpload, type Bill, type Plan, type PlanItem } from "./api";
import { qty } from "./components";

export const purposeLabel = (p: string) => ({ stock: tr("Normal stock purchase", "ຊື້ເຂົ້າສະຕັອກ"), project: tr("A project", "ໂຄງການ"), asset: tr("A property asset", "ຊັບສິນ") })[p] ?? p;

const STEPS = (): string[] => [tr("Approval", "ອະນຸມັດ"), tr("With Purchasing", "ຢູ່ຈັດຊື້"), tr("Being bought", "ກຳລັງຊື້"), tr("All received", "ຮັບຄົບແລ້ວ")];

function itemStatus(it: PlanItem, stage: number) {
  if (it.received_at) return <span className="tag-ok">{tr("Received", "ຮັບແລ້ວ")}</span>;
  if (it.bought_at) return <span className="tag-pending">{tr("Bought — to receive", "ຊື້ແລ້ວ — ລໍຖ້າຮັບ")}</span>;
  if (stage >= 1) return <span className="tag-muted">{tr("Purchasing to buy", "ລໍຖ້າຈັດຊື້")}</span>;
  return <span className="tag-muted">{tr("Waiting for approval", "ລໍຖ້າອະນຸມັດ")}</span>;
}

/** One procurement plan: where it stands, who signed, its items — and the actions the viewer may take */
export function PlanCard({ p, mode, onEdit }: { p: Plan; mode: "inventory" | "purchasing"; onEdit?: (p: Plan) => void }) {
  const sign = useSignPlan();
  const dlg = useDialogs();
  const [buying, setBuying] = useState<PlanItem | null>(null);
  const signed = new Map(p.signs.map((s) => [s.role, s]));
  async function decide(decision: "approve" | "reject") {
    let note = "";
    if (decision === "reject") {
      const n = window.prompt(tr("Why is it rejected?", "ເປັນຫຍັງຈຶ່ງປະຕິເສດ?"), "");
      if (!n) return;
      note = n;
    }
    try {
      const res = await sign.mutateAsync({ id: p.id, decision, note });
      dlg.success(decision === "approve" ? tr("Signed", "ເຊັນແລ້ວ") : tr("Rejected", "ປະຕິເສດແລ້ວ"), res.status === "approved" ? tr(`${p.no} is approved — sent to Purchasing.`, `${p.no} ອະນຸມັດແລ້ວ — ສົ່ງໃຫ້ຈັດຊື້.`) : p.no);
    } catch (e) {
      dlg.error(tr("Could not sign", "ເຊັນບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="card">
      <div className="fin-card-h">
        <h3>{p.no}</h3>
        <span className="c-soft">
          {purposeLabel(p.purpose)}
          {p.project && ` — ${p.project}`} · {p.note || "—"} · {fmtDate(p.date)} · {tr(`requested by ${p.requested_by}`, `ຂໍໂດຍ ${p.requested_by}`)}
          {p.assignee && ` · ${tr(`assigned to ${p.assignee}`, `ມອບໃຫ້ ${p.assignee}`)}`}
        </span>
        <b className="mono">{lak(p.total)}</b>
      </div>
      {p.stage < 0 ? (
        <p className="pay-period">✕ {tr("Rejected", "ຖືກປະຕິເສດ")} — {p.signs.filter((s) => s.decision === "reject").map((s) => `${roleLabel(s.role)}: ${s.note}`).join("; ")}</p>
      ) : (
        <ol className="plan-steps">
          {STEPS().map((n, i) => (
            <li key={n} className={i < p.stage || p.stage === 3 ? "done" : i === p.stage ? "now" : ""}>
              <span>{i < p.stage || p.stage === 3 ? "✓" : i + 1}</span>
              {n}
            </li>
          ))}
        </ol>
      )}
      {p.status === "waiting" && (
        <div className="plan-signs">
          {p.required.map((r) => {
            const s = signed.get(r);
            return (
              <span key={r} className={s ? (s.decision === "approve" ? "tag-ok" : "tag-low") : "tag-pending"} title={s ? `${s.by} · ${fmtDate(s.at.slice(0, 10))}` : ""}>
                {roleLabel(r)} {s ? (s.decision === "approve" ? tr("✓ signed", "✓ ເຊັນແລ້ວ") : tr("✕ rejected", "✕ ປະຕິເສດ")) : tr("— waiting", "— ລໍຖ້າ")}
              </span>
            );
          })}
          <span className="hint">{p.mode === "any" ? tr("any one of them", "ຄົນໃດຄົນໜຶ່ງ") : tr("all of them", "ທຸກຄົນ")}</span>
          {p.can_sign && (
            <span className="plan-sign-btns">
              <button type="button" className="submit-btn" disabled={sign.isPending} onClick={() => decide("approve")}>✍ {tr("Sign — approve", "ເຊັນ — ອະນຸມັດ")}</button>
              <button type="button" className="mini-btn flag" disabled={sign.isPending} onClick={() => decide("reject")}>{tr("Reject", "ປະຕິເສດ")}</button>
            </span>
          )}
          {mode === "inventory" && p.editable && onEdit && (
            <button type="button" className="mini-btn" onClick={() => onEdit(p)}>✏ {tr("Edit", "ແກ້ໄຂ")}</button>
          )}
        </div>
      )}
      <Table head={[tr("Item", "ສິນຄ້າ"), tr("Planned", "ແຜນ"), tr("Total", "ລວມ"), tr("Bought", "ຊື້ຈິງ"), tr("Status", "ສະຖານະ"), ""]}>
        {p.items.map((it) => (
          <tr key={it.id}>
            <td><b>{it.name}</b></td>
            <td className="mono">{qty(it.qty)} {it.unit} × {lak(it.price)}</td>
            <td className="mono">{lak(it.qty * it.price)}</td>
            <td className="mono">{it.bought_qty != null ? `${qty(it.bought_qty)} × ${lak(it.bought_price ?? 0)}` : "—"}</td>
            <td>{itemStatus(it, p.stage)}{it.bill_no && <div className="hint">{it.bill_no}</div>}</td>
            <td style={{ textAlign: "right" }}>
              {mode === "purchasing" && p.status === "approved" && !it.bought_at && (
                <button type="button" className="submit-btn" onClick={() => setBuying(it)}>{tr("Mark purchased", "ໝາຍວ່າຊື້ແລ້ວ")}</button>
              )}
            </td>
          </tr>
        ))}
      </Table>
      <Modal wide open={!!buying} onClose={() => setBuying(null)} title={buying ? tr(`Purchased — ${buying.name}`, `ຊື້ແລ້ວ — ${buying.name}`) : ""}>
        {buying && <BuyForm key={buying.id} it={buying} onDone={() => setBuying(null)} />}
      </Modal>
    </div>
  );
}

function BuyForm({ it, onDone }: { it: PlanItem; onDone: () => void }) {
  const buy = useBuyItem();
  const dlg = useDialogs();
  const [n, setN] = useState(String(it.qty));
  const [price, setPrice] = useState(String(it.price));
  async function save() {
    try {
      await buy.mutateAsync({ id: it.id, qty: Number(n), price: Number(price) });
      onDone();
      dlg.success(tr("Marked purchased", "ໝາຍວ່າຊື້ແລ້ວ"), tr("Inventory has been told to receive it.", "ແຈ້ງສາງໃຫ້ຮັບເຂົ້າແລ້ວ."));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <p className="hint" style={{ marginTop: 0 }}>{tr(`Planned: ${qty(it.qty)} ${it.unit} × ${lak(it.price)}. Type what was actually bought.`, `ແຜນ: ${qty(it.qty)} ${it.unit} × ${lak(it.price)}. ພິມຈຳນວນ ແລະ ລາຄາທີ່ຊື້ຈິງ.`)}</p>
      <div className="land-row">
        <Field label={tr("Qty bought", "ຈຳນວນທີ່ຊື້")}><input type="number" min={0} value={n} onChange={(e) => setN(e.target.value)} /></Field>
        <Field label={tr("Unit price paid (₭)", "ລາຄາຕໍ່ໜ່ວຍ (₭)")}><input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
      </div>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
        <button type="button" className="submit-btn" disabled={!(Number(n) > 0) || Number(price) < 0 || buy.isPending} onClick={save}>{tr("Mark purchased", "ໝາຍວ່າຊື້ແລ້ວ")}</button>
      </div>
    </div>
  );
}

/** Bill number, supplier, how it was paid, photos — then it goes to the CFO */
export function CreateBillForm({ nextNo, total, summary, defaultSupplier, onSubmit, onDone }: {
  nextNo: string; total: number; summary: string; defaultSupplier: string;
  onSubmit: (b: { no: string; supplier: string; date: string; pay: "cash" | "credit" }) => Promise<{ id: string; no: string; total: number }>;
  onDone: () => void;
}) {
  const dlg = useDialogs();
  const upload = useUpload();
  const [no, setNo] = useState("");
  const [supplier, setSupplier] = useState(defaultSupplier);
  const [date, setDate] = useState(today());
  const [pay, setPay] = useState<"cash" | "credit">("cash");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      const res = await onSubmit({ no, supplier, date, pay });
      for (const f of files) {
        const form = new FormData();
        form.append("file", f);
        await upload.mutateAsync({ path: `/inv/bills/${res.id}/files`, form });
      }
      onDone();
      dlg.success(tr(`${res.no} created`, `ສ້າງ ${res.no} ແລ້ວ`), tr(`${lak(res.total)} — sent to the CFO.`, `${lak(res.total)} — ສົ່ງໃຫ້ CFO ແລ້ວ.`));
    } catch (e) {
      dlg.error(tr("Could not create the bill", "ສ້າງບິນບໍ່ໄດ້"), e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="modal-form">
      <p className="hint" style={{ marginTop: 0 }}>{summary} · <b>{lak(total)}</b></p>
      <div className="land-row">
        <Field label={tr("Bill number", "ເລກບິນ")} hint={tr(`Blank = ${nextNo}`, `ວ່າງ = ${nextNo}`)}><input className="mono" value={no} onChange={(e) => setNo(e.target.value)} placeholder={nextNo} /></Field>
        <Field label={tr("Supplier", "ຜູ້ສະໜອງ")} grow={2}><input value={supplier} onChange={(e) => setSupplier(e.target.value)} /></Field>
        <Field label={tr("Date", "ວັນທີ")}><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
      </div>
      <Field label={tr("How was it paid?", "ຈ່າຍແນວໃດ?")}>
        <select value={pay} onChange={(e) => setPay(e.target.value as "cash" | "credit")}>
          <option value="cash">{tr("Cash / debit — paid now", "ເງິນສົດ / ໂອນ — ຈ່າຍແລ້ວ")}</option>
          <option value="credit">{tr("Credit — the supplier is owed", "ສິນເຊື່ອ — ຕິດໜີ້ຜູ້ສະໜອງ")}</option>
        </select>
      </Field>
      <Field label={tr("Bill photos & files (optional)", "ຮູບບິນ ແລະ ໄຟລ໌ (ບໍ່ບັງຄັບ)")} hint={files.length ? files.map((f) => f.name).join(", ") : tr("Photos or PDF, up to 10 MB each", "ຮູບ ຫຼື PDF, ບໍ່ເກີນ 10 MB")}>
        <input type="file" multiple accept="image/*,application/pdf" onChange={(e) => setFiles([...(e.target.files ?? [])])} />
      </Field>
      <p className="hint">{tr("Only the CFO can mark a credit bill paid.", "ສະເພາະ CFO ເທົ່ານັ້ນ ທີ່ໝາຍບິນສິນເຊື່ອວ່າຈ່າຍແລ້ວ.")}</p>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
        <button type="button" className="submit-btn" disabled={busy} onClick={save}>🧾 {tr("Create bill", "ສ້າງບິນ")}</button>
      </div>
    </div>
  );
}

export function BillFiles({ b }: { b: Bill }) {
  if (!b.files.length) return <span className="c-soft">—</span>;
  return (
    <span className="bill-files">
      {b.files.map((f) => (
        <a key={f.id} href={photoSrc(f.url) ?? "#"} target="_blank" rel="noreferrer" title={f.name}>
          {f.is_slip ? "🏦" : f.url.endsWith(".pdf") ? "📄" : "🖼"}
        </a>
      ))}
    </span>
  );
}

/** Payment status of every bill; the CFO also pays credit bills here (bank slip required) */
export function BillsView({ cfo, path = "/inv/bills" }: { cfo?: boolean; path?: string }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [owed, setOwed] = useState(false);
  const bills = useBills({ from: from || undefined, to: to || undefined, owed }, path);
  const [paying, setPaying] = useState<Bill | null>(null);
  const list = bills.data ?? [];
  const sum = (f: (b: Bill) => boolean) => list.filter(f).reduce((s, b) => s + b.total, 0);
  return (
    <>
      <div className="land-row">
        <Field label={tr("From", "ຈາກວັນທີ")}><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label={tr("To", "ຫາວັນທີ")}><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        <label className="fin-check" style={{ alignSelf: "center" }}><input type="checkbox" checked={owed} onChange={(e) => setOwed(e.target.checked)} /> {tr("Credit (unpaid) only", "ສະເພາະສິນເຊື່ອທີ່ຍັງບໍ່ຈ່າຍ")}</label>
      </div>
      <div className="kpi-row" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <KpiCard dark={cfo} label={tr("Owed to suppliers", "ຕິດໜີ້ຜູ້ສະໜອງ")} value={lak(sum((b) => b.status === "owed"))} sub={tr(`${list.filter((b) => b.status === "owed").length} credit bill(s)`, `${list.filter((b) => b.status === "owed").length} ບິນສິນເຊື່ອ`)} />
        <KpiCard tone="moss" label={tr("Paid", "ຈ່າຍແລ້ວ")} value={lak(sum((b) => b.status === "paid"))} />
        <KpiCard label={tr("Bills", "ບິນ")} value={list.length} />
      </div>
      <DataState loading={bills.isLoading} error={bills.error}>
        <Table head={[tr("Bill", "ບິນ"), tr("Date", "ວັນທີ"), tr("Supplier", "ຜູ້ສະໜອງ"), tr("Items", "ລາຍການ"), tr("Total", "ລວມ"), tr("Payment", "ການຈ່າຍ"), tr("Files", "ໄຟລ໌"), tr("Status", "ສະຖານະ"), ""]}>
          {list.length === 0 && <EmptyRow cols={9}>{tr("No bills match.", "ບໍ່ພົບບິນ.")}</EmptyRow>}
          {list.map((b) => (
            <tr key={b.id}>
              <td className="mono">{b.no}</td>
              <td style={{ whiteSpace: "nowrap" }}>{fmtDate(b.date)}</td>
              <td>{b.supplier || "—"}</td>
              <td className="hint">{b.items}</td>
              <td className="mono">{lak(b.total)}</td>
              <td>{b.pay === "credit" ? tr("Credit", "ສິນເຊື່ອ") : tr("Cash / debit", "ເງິນສົດ / ໂອນ")}</td>
              <td><BillFiles b={b} /></td>
              <td>{b.status === "paid" ? <span className="tag-ok">{tr("Paid", "ຈ່າຍແລ້ວ")}{b.paid_on ? ` · ${fmtDate(b.paid_on)}` : ""}</span> : <span className="tag-pending">{tr("Owed to supplier", "ຕິດໜີ້ຜູ້ສະໜອງ")}</span>}</td>
              <td style={{ textAlign: "right" }}>{cfo && b.status === "owed" && <button type="button" className="submit-btn" onClick={() => setPaying(b)}>{tr("Mark paid", "ໝາຍວ່າຈ່າຍແລ້ວ")}</button>}</td>
            </tr>
          ))}
        </Table>
      </DataState>
      <Modal wide open={!!paying} onClose={() => setPaying(null)} title={paying ? tr(`Mark paid — ${paying.no}`, `ໝາຍວ່າຈ່າຍແລ້ວ — ${paying.no}`) : ""}>
        {paying && <PayForm key={paying.id} b={paying} onDone={() => setPaying(null)} />}
      </Modal>
    </>
  );
}

function PayForm({ b, onDone }: { b: Bill; onDone: () => void }) {
  const upload = useUpload();
  const dlg = useDialogs();
  const [slip, setSlip] = useState<File | null>(null);
  const [date, setDate] = useState(today());
  async function save() {
    if (!slip) return;
    const form = new FormData();
    form.append("slip", slip);
    form.append("date", date);
    try {
      await upload.mutateAsync({ path: `/fin/cfo/bills/${b.id}/paid`, form });
      onDone();
      dlg.success(tr(`${b.no} marked paid`, `${b.no} ໝາຍວ່າຈ່າຍແລ້ວ`), tr("Purchasing, the Accountant and Inventory have been told.", "ແຈ້ງຈັດຊື້, ບັນຊີ ແລະ ສາງແລ້ວ."));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <p className="hint" style={{ marginTop: 0 }}>{b.supplier} · <b>{lak(b.total)}</b> — {tr("upload a photo of the bank slip to confirm the payment.", "ອັບໂຫຼດຮູບສະລິບທະນາຄານ ເພື່ອຢືນຢັນການຈ່າຍ.")}</p>
      <div className="land-row">
        <Field label={tr("Bank slip photo", "ຮູບສະລິບ")} grow={2} hint={slip?.name}><input type="file" accept="image/*,application/pdf" onChange={(e) => setSlip(e.target.files?.[0] ?? null)} /></Field>
        <Field label={tr("Paid on", "ວັນທີຈ່າຍ")}><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
      </div>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
        <button type="button" className="submit-btn" disabled={!slip || upload.isPending} onClick={save}>✅ {tr("Mark paid", "ໝາຍວ່າຈ່າຍແລ້ວ")}</button>
      </div>
    </div>
  );
}

/** Team notifications: payment status, approvals, bills … (reading marks them read) */
export function TeamNotesView() {
  const n = useTeamNotes(true);
  return (
    <DataState loading={n.isLoading} error={n.error}>
      <Table head={[tr("When", "ເວລາ"), tr("Update", "ຂໍ້ຄວາມ"), ""]}>
        {(n.data ?? []).length === 0 && <EmptyRow cols={3}>{tr("No notifications yet.", "ຍັງບໍ່ມີການແຈ້ງເຕືອນ.")}</EmptyRow>}
        {(n.data ?? []).map((x) => (
          <tr key={x.id}>
            <td style={{ whiteSpace: "nowrap" }}>{fmtDate(x.at.slice(0, 10))} <span className="c-soft">{fmtTime(x.at)}</span></td>
            <td>{x.link ? <Link href={x.link}>{x.message}</Link> : x.message}</td>
            <td style={{ textAlign: "right" }}>{!x.read && <span className="tag-pending">{tr("New", "ໃໝ່")}</span>}</td>
          </tr>
        ))}
      </Table>
    </DataState>
  );
}

export { useCreateBill };
