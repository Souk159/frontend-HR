"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak, today } from "@/lib/format";
import { useInvProjects, useNextPlanNo, usePlans, usePurchasers, useSavePlan, useStock, type InvItem, type Plan } from "@/features/inventory/api";
import { ItemPicker, OutletSelect, qty } from "@/features/inventory/components";
import { PlanCard, purposeLabel } from "@/features/inventory/purchasing";
import { Tabs, downloadCSV } from "@/features/finance/components";

type Tab = "new" | "mine" | "done" | "hist";
type Line = { item_id: string | null; name: string; unit: string; qty: number; price: number };

/** v249 Procurement plans: ask Purchasing to buy; GM / COO / CEO sign; Purchasing buys; Inventory receives. */
export default function PlansPage() {
  const plans = usePlans();
  const [tab, setTab] = useState<Tab>("mine");
  const [editing, setEditing] = useState<Plan | null>(null);
  const list = plans.data?.plans ?? [];
  const open = list.filter((p) => p.stage >= 0 && p.stage < 3);
  return (
    <div className="subview">
      <Lede>{tr("Ask Purchasing to buy something. A plan needs the signatures set in “Who approves what” (GM, COO and CEO by default); then Purchasing buys it and you receive it. Nothing touches stock until it is received.", "ຂໍໃຫ້ຈັດຊື້ຊື້ສິນຄ້າ. ແຜນຕ້ອງມີລາຍເຊັນຕາມ “ກົດການອະນຸມັດ” (ຄ່າເລີ່ມຕົ້ນ GM, COO ແລະ CEO); ຈາກນັ້ນຈັດຊື້ຊື້ ແລະ ສາງຮັບເຂົ້າ. ສະຕັອກບໍ່ປ່ຽນ ຈົນກວ່າຈະຮັບເຂົ້າ.")}</Lede>
      <Tabs<Tab> value={tab} onChange={(t) => { setTab(t); if (t !== "new") setEditing(null); }} items={[
        ["new", editing ? tr(`Edit ${editing.no}`, `ແກ້ ${editing.no}`) : tr("New plan", "ແຜນໃໝ່")],
        ["mine", <>{tr("In progress", "ກຳລັງດຳເນີນ")}{open.length > 0 && <span className="fin-count">{open.length}</span>}</>],
        ["done", tr("Finished", "ສຳເລັດ / ປະຕິເສດ")],
        ["hist", tr("Planned vs. actual", "ແຜນ ທຽບກັບ ຕົວຈິງ")],
      ]} />
      <DataState loading={plans.isLoading} error={plans.error}>
        {tab === "new" && <PlanForm key={editing?.id ?? "new"} edit={editing} onSaved={() => { setEditing(null); setTab("mine"); }} />}
        {tab === "mine" && (open.length ? open.map((p) => <PlanCard key={p.id} p={p} mode="inventory" onEdit={(x) => { setEditing(x); setTab("new"); }} />) : <p className="empty">{tr("No plans in progress.", "ບໍ່ມີແຜນທີ່ກຳລັງດຳເນີນ.")}</p>)}
        {tab === "done" && (list.filter((p) => p.stage === 3 || p.stage < 0).map((p) => <PlanCard key={p.id} p={p} mode="inventory" />))}
        {tab === "hist" && <History plans={list} />}
      </DataState>
    </div>
  );
}

function PlanForm({ edit, onSaved }: { edit: Plan | null; onSaved: () => void }) {
  const dlg = useDialogs();
  const save = useSavePlan();
  const next = useNextPlanNo();
  const purchasers = usePurchasers();
  const projects = useInvProjects();
  const stock = useStock();
  const [date, setDate] = useState(edit?.date ?? today());
  const [requestedBy, setRequestedBy] = useState(edit?.requested_by ?? "");
  const [purpose, setPurpose] = useState<string>(edit?.purpose ?? "stock");
  const [project, setProject] = useState(edit?.project_id ?? "");
  const [outlet, setOutlet] = useState(edit?.outlet_id ?? "");
  const [assignee, setAssignee] = useState(edit?.assigned_to ?? "");
  const [note, setNote] = useState(edit?.note ?? "");
  const [lines, setLines] = useState<Line[]>(edit ? edit.items.map((i) => ({ item_id: i.item_id, name: i.name, unit: i.unit, qty: i.qty, price: i.price })) : []);
  const [picked, setPicked] = useState<InvItem | null>(null);
  const [typed, setTyped] = useState("");
  const [unit, setUnit] = useState("");
  const [n, setN] = useState("");
  const [price, setPrice] = useState("");
  const [key, setKey] = useState(0);
  const total = lines.reduce((s, l) => s + l.qty * l.price, 0);
  const low = (stock.data ?? []).filter((r) => r.low);

  function add() {
    const name = picked?.name ?? typed.replace(/ · .*$/, "").trim();
    if (!name || !(Number(n) > 0)) return;
    setLines([...lines, { item_id: picked?.id ?? null, name, unit: picked?.unit ?? (unit || "piece"), qty: Number(n), price: Number(price) || picked?.last_cost || 0 }]);
    setPicked(null); setTyped(""); setUnit(""); setN(""); setPrice(""); setKey((k) => k + 1);
  }
  function addLow() {
    const m = new Map<string, Line>();
    for (const r of low) {
      const cur = m.get(r.item_id) ?? { item_id: r.item_id, name: r.name, unit: r.unit, qty: 0, price: r.unit_cost };
      cur.qty += Math.max(1, Math.ceil(r.min * 2 - r.qty));
      m.set(r.item_id, cur);
    }
    setLines([...lines, ...[...m.values()].filter((l) => !lines.some((x) => x.item_id === l.item_id))]);
  }
  async function submit() {
    try {
      const res = await save.mutateAsync({ id: edit?.id, date, requested_by: requestedBy, purpose, project_id: purpose === "project" ? project : null, outlet_id: outlet || null, note, assigned_to: assignee || null, items: lines });
      dlg.success(edit ? tr("Plan saved", "ບັນທຶກແຜນແລ້ວ") : tr(`${res.no} sent for signatures`, `ສົ່ງ ${res.no} ໄປຂໍລາຍເຊັນແລ້ວ`), tr(`${lak(total)} — the signers have been told.`, `${lak(total)} — ແຈ້ງຜູ້ເຊັນແລ້ວ.`));
      onSaved();
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="card">
      <div className="land-row">
        <Field label={tr("Plan no.", "ເລກແຜນ")}><input className="mono" value={edit?.no ?? next.data?.no ?? "…"} readOnly /></Field>
        <Field label={tr("Plan date", "ວັນທີແຜນ")}><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
        <Field label={tr("Requested by", "ຂໍໂດຍ")}><input value={requestedBy} onChange={(e) => setRequestedBy(e.target.value)} placeholder={tr("Name or department", "ຊື່ ຫຼື ພະແນກ")} /></Field>
        <Field label={tr("Assign to (Purchasing)", "ມອບໃຫ້ (ຈັດຊື້)")}>
          <select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            <option value="">{tr("— anyone in Purchasing —", "— ຜູ້ໃດກໍໄດ້ໃນຈັດຊື້ —")}</option>
            {(purchasers.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
      </div>
      <div className="land-row">
        <Field label={tr("This plan is for", "ແຜນນີ້ສຳລັບ")}>
          <select value={purpose} onChange={(e) => setPurpose(e.target.value)}>
            {["stock", "project", "asset"].map((p) => <option key={p} value={p}>{purposeLabel(p)}</option>)}
          </select>
        </Field>
        {purpose === "project" ? (
          <Field label={tr("Project", "ໂຄງການ")}>
            <select value={project} onChange={(e) => setProject(e.target.value)}>
              <option value="">{tr("— pick —", "— ເລືອກ —")}</option>
              {(projects.data?.projects ?? []).filter((p) => p.status === "active").map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
        ) : (
          <Field label={purpose === "stock" ? tr("Receive into", "ຮັບເຂົ້າ") : tr("For which outlet", "ສຳລັບຈຸດໃດ")}><OutletSelect value={outlet} onChange={setOutlet} all={tr("— decide when it arrives —", "— ຕັດສິນຕອນມາຮອດ —")} /></Field>
        )}
        <Field label={tr("Purpose / notes", "ຈຸດປະສົງ / ໝາຍເຫດ")} grow={2}><input value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr("e.g. Weekly kitchen restock", "ເຊັ່ນ ເຕີມຄົວປະຈຳອາທິດ")} /></Field>
      </div>
      <h3 className="fin-section-t">{tr("Items", "ລາຍການ")}{low.length > 0 && <button type="button" className="mini-btn" style={{ marginLeft: 10 }} onClick={addLow}>+ {tr(`All low items (${low.length})`, `ສິນຄ້າໃກ້ໝົດທັງໝົດ (${low.length})`)}</button>}</h3>
      <div className="land-row" style={{ alignItems: "flex-end" }}>
        <Field label={tr("Item — from the catalog or a new one", "ສິນຄ້າ — ຈາກລາຍການ ຫຼື ໃໝ່")} grow={3}><ItemPicker key={key} onPick={(i, t) => { setPicked(i); setTyped(t); if (i) setPrice(String(i.last_cost || "")); }} /></Field>
        {!picked && <Field label={tr("Unit", "ຫົວໜ່ວຍ")}><input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="kg, L, piece…" /></Field>}
        <Field label={tr("Qty", "ຈຳນວນ")} style={{ maxWidth: 100 }}><input type="number" min={0} value={n} onChange={(e) => setN(e.target.value)} /></Field>
        <Field label={tr("Unit price (₭)", "ລາຄາ/ໜ່ວຍ (₭)")}><input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
        <button type="button" className="add-line-btn" style={{ marginBottom: 12 }} disabled={!(picked || typed.trim()) || !(Number(n) > 0)} onClick={add}>+ {tr("Add", "ເພີ່ມ")}</button>
      </div>
      <Table head={[tr("Item", "ສິນຄ້າ"), tr("Qty", "ຈຳນວນ"), tr("Unit price", "ລາຄາ/ໜ່ວຍ"), tr("Total", "ລວມ"), ""]}>
        {lines.length === 0 && <EmptyRow cols={5}>{tr("Add the first item above.", "ເພີ່ມລາຍການທຳອິດຂ້າງເທິງ.")}</EmptyRow>}
        {lines.map((l, i) => (
          <tr key={i}>
            <td><b>{l.name}</b>{!l.item_id && <span className="tag-pending" style={{ marginLeft: 6 }}>{tr("new", "ໃໝ່")}</span>}</td>
            <td><input type="number" min={0} className="fin-num" value={l.qty} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)))} /> {l.unit}</td>
            <td><input type="number" min={0} className="fin-num wide" value={l.price} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, price: Number(e.target.value) } : x)))} /></td>
            <td className="mono">{lak(l.qty * l.price)}</td>
            <td style={{ textAlign: "right" }}><button type="button" className="mini-btn flag" onClick={() => setLines(lines.filter((_, j) => j !== i))}>✕</button></td>
          </tr>
        ))}
        {lines.length > 0 && <tr className="fin-total-row"><td colSpan={3}>{tr("Total", "ລວມ")}</td><td className="mono">{lak(total)}</td><td /></tr>}
      </Table>
      <div className="modal-actions">
        <button type="button" className="submit-btn" disabled={!lines.length || lines.some((l) => !(l.qty > 0)) || (purpose === "project" && !project) || save.isPending} onClick={submit}>
          {edit ? tr("Save changes", "ບັນທຶກການແກ້ໄຂ") : tr("Send for signatures", "ສົ່ງຂໍລາຍເຊັນ")}
        </button>
      </div>
    </div>
  );
}

function History({ plans }: { plans: Plan[] }) {
  const rows = plans.flatMap((p) => p.items.map((it) => ({ p, it })));
  const planned = (r: (typeof rows)[number]) => r.it.qty * r.it.price;
  const actual = (r: (typeof rows)[number]) => (r.it.recv_qty != null ? r.it.recv_qty * (r.it.recv_price ?? 0) : r.it.bought_qty != null ? r.it.bought_qty * (r.it.bought_price ?? 0) : null);
  return (
    <>
      <div className="land-row" style={{ justifyContent: "flex-end" }}>
        <button type="button" className="mini-btn" disabled={!rows.length} onClick={() => downloadCSV("procurement-plans.csv", [
          [tr("Plan", "ແຜນ"), tr("Date", "ວັນທີ"), tr("Requested by", "ຂໍໂດຍ"), tr("Item", "ສິນຄ້າ"), tr("Planned qty", "ຈຳນວນແຜນ"), tr("Planned price", "ລາຄາແຜນ"), tr("Actual qty", "ຈຳນວນຈິງ"), tr("Actual price", "ລາຄາຈິງ")],
          ...rows.map(({ p, it }) => [p.no, p.date, p.requested_by, it.name, it.qty, it.price, it.recv_qty ?? it.bought_qty ?? "", it.recv_price ?? it.bought_price ?? ""]),
        ])}>{tr("Export to Excel", "ສົ່ງອອກ Excel")}</button>
      </div>
      <Table head={[tr("Plan", "ແຜນ"), tr("Date", "ວັນທີ"), tr("Item", "ສິນຄ້າ"), tr("Planned", "ແຜນ"), tr("Actual", "ຕົວຈິງ"), tr("Difference", "ຜົນຕ່າງ")]}>
        {rows.length === 0 && <EmptyRow cols={6}>{tr("No plans yet.", "ຍັງບໍ່ມີແຜນ.")}</EmptyRow>}
        {rows.map((r) => {
          const a = actual(r);
          const d = a == null ? null : a - planned(r);
          return (
            <tr key={r.it.id}>
              <td className="mono">{r.p.no}</td><td>{fmtDate(r.p.date)}</td><td><b>{r.it.name}</b></td>
              <td className="mono">{qty(r.it.qty)} × {lak(r.it.price)}</td>
              <td className="mono">{a == null ? "—" : `${qty(r.it.recv_qty ?? r.it.bought_qty ?? 0)} × ${lak(r.it.recv_price ?? r.it.bought_price ?? 0)}`}</td>
              <td className={`mono ${d == null ? "" : d > 0 ? "c-clay" : "c-moss"}`}>{d == null ? "—" : `${d > 0 ? "+" : ""}${lak(d)}`}</td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
