"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { useCreateProject, useProjectCosts, useProjects, type Project } from "@/features/finance/api";
import { useCapitalizeProject } from "@/features/executive/api";
import { PropSelect } from "@/features/executive/ui";
import { CATEGORIES, catLabel, downloadCSV, pct } from "@/features/finance/components";

/** v249 Projects: the GM / COO / CEO set up construction & expansion projects, follow the spend, and turn a finished one into an asset. */
export default function ExecProjects() {
  const p = useProjects();
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<Project | null>(null);
  const [cap, setCap] = useState<Project | null>(null);
  const list = p.data?.projects ?? [];
  const canCreate = !!p.data?.can_create;
  return (
    <div className="subview">
      <Lede>{tr("Set up a project and its budget; the accountants tag invoices to it. When it is finished, capitalise it — the total spent becomes one asset in the register.", "ສ້າງໂຄງການ ແລະ ງົບປະມານ; ບັນຊີຈະລົງໃບແຈ້ງໜີ້ໃສ່. ເມື່ອສຳເລັດ ໃຫ້ປ່ຽນເປັນຊັບສິນ — ຍອດທີ່ໃຊ້ທັງໝົດ ກາຍເປັນຊັບສິນ 1 ລາຍການ.")}</Lede>
      <DataState loading={p.isLoading} error={p.error}>
        <div className="fin-projects">
          {list.map((x) => {
            const used = x.budget ? (x.spent / x.budget) * 100 : 0;
            return (
              <div key={x.id} className="card fin-project">
                <div className="fin-card-h">
                  <h3>{x.name}</h3>
                  <span className={x.status === "active" ? "tag-ok" : "tag-muted"}>{x.status === "active" ? tr("Active", "ກຳລັງດຳເນີນ") : tr("Finished", "ສຳເລັດແລ້ວ")}</span>
                </div>
                <p className="hint" style={{ margin: "0 0 6px" }}>{[x.property, x.description].filter(Boolean).join(" · ") || "—"}</p>
                <div className={`fin-bar${used > 100 ? " over" : used > 80 ? " near" : ""}`}><i style={{ width: `${Math.min(100, used)}%` }} /></div>
                <div className="fin-project-foot">
                  <span>{tr("Spent", "ໃຊ້ແລ້ວ")} <b className="mono">{lak(x.spent)}</b> · {pct(x.spent, x.budget)}</span>
                  <span className="c-soft">{tr("Budget", "ງົບປະມານ")} {lak(x.budget)}</span>
                </div>
                <div className="chip-row" style={{ marginTop: 8 }}>
                  <button type="button" className="mini-btn" onClick={() => setOpen(x)}>{tr("Cost lines", "ລາຍການຕົ້ນທຶນ")}</button>
                  {canCreate && x.status === "active" && x.spent > 0 && (
                    <button type="button" className="mini-btn primary" onClick={() => setCap(x)}>{tr("Capitalise as asset", "ປ່ຽນເປັນຊັບສິນ")}</button>
                  )}
                </div>
              </div>
            );
          })}
          {canCreate && (
            <button type="button" className="card fin-project-new" onClick={() => setCreating(true)}>+ {tr("New project", "ໂຄງການໃໝ່")}</button>
          )}
        </div>
        {list.length === 0 && !canCreate && <p className="empty">{tr("No project yet.", "ຍັງບໍ່ມີໂຄງການ.")}</p>}
      </DataState>
      <Modal wide open={creating} onClose={() => setCreating(false)} title={tr("New project", "ໂຄງການໃໝ່")}>
        {creating && <NewProject onDone={() => setCreating(false)} />}
      </Modal>
      <Modal wide open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""}>
        {open && <Costs p={open} />}
      </Modal>
      <Modal open={!!cap} onClose={() => setCap(null)} title={tr("Capitalise project", "ປ່ຽນໂຄງການເປັນຊັບສິນ")}>
        {cap && <Capitalise p={cap} onDone={() => setCap(null)} />}
      </Modal>
    </div>
  );
}

function Costs({ p }: { p: Project }) {
  const c = useProjectCosts({ project_id: p.id });
  const rows = c.data ?? [];
  return (
    <DataState loading={c.isLoading} error={c.error}>
      <Table head={[tr("Date", "ວັນທີ"), tr("Invoice", "ເລກໃບ"), tr("Supplier", "ຜູ້ສະໜອງ"), tr("Description", "ລາຍລະອຽດ"), tr("Qty", "ຈຳນວນ"), tr("Amount", "ຈຳນວນເງິນ")]}>
        {rows.length === 0 && <EmptyRow cols={6}>{tr("No cost logged yet.", "ຍັງບໍ່ມີຕົ້ນທຶນ.")}</EmptyRow>}
        {rows.map((r) => (
          <tr key={r.id}>
            <td style={{ whiteSpace: "nowrap" }}>{fmtDate(r.date)}</td>
            <td className="mono">{r.no}</td>
            <td>{r.supplier || "—"}</td>
            <td>{r.description}</td>
            <td className="mono">{r.qty}</td>
            <td className="mono">{lak(r.amount)}</td>
          </tr>
        ))}
      </Table>
      <div className="modal-actions">
        <span className="c-soft">{tr(`Total ${lak(p.spent)} of ${lak(p.budget)}`, `ລວມ ${lak(p.spent)} ຈາກ ${lak(p.budget)}`)}</span>
        <button type="button" className="mini-btn" disabled={!rows.length}
          onClick={() => downloadCSV(`project-${p.name}`, [["Date", "Invoice", "Supplier", "Description", "Qty", "Amount"], ...rows.map((r) => [r.date, r.no, r.supplier, r.description, r.qty, r.amount])])}>
          ⬇ CSV
        </button>
      </div>
    </DataState>
  );
}

function Capitalise({ p, onDone }: { p: Project; onDone: () => void }) {
  const dlg = useDialogs();
  const cap = useCapitalizeProject();
  const [cat, setCat] = useState("Building & fixtures");
  const [life, setLife] = useState("20");
  async function save() {
    if (!window.confirm(tr(`Close ${p.name} and add ${lak(p.spent)} to the asset register? No more costs can be tagged to it.`, `ປິດ ${p.name} ແລະ ເພີ່ມ ${lak(p.spent)} ເຂົ້າທະບຽນຊັບສິນ? ຈະລົງຕົ້ນທຶນເພີ່ມບໍ່ໄດ້ອີກ.`))) return;
    try {
      const r = await cap.mutateAsync({ id: p.id, category: cat, life_years: Number(life) });
      onDone();
      dlg.success(tr("Project capitalised", "ປ່ຽນເປັນຊັບສິນແລ້ວ"), tr(`Asset ${r.asset_code} — ${lak(r.amount)}`, `ຊັບສິນ ${r.asset_code} — ${lak(r.amount)}`));
    } catch (e) {
      dlg.error(tr("Could not capitalise", "ປ່ຽນເປັນຊັບສິນບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <p>{tr(`${p.name} — ${lak(p.spent)} spent becomes one asset.`, `${p.name} — ຍອດ ${lak(p.spent)} ກາຍເປັນຊັບສິນ 1 ລາຍການ.`)}</p>
      <div className="land-row">
        <Field label={tr("Asset category", "ປະເພດຊັບສິນ")}>
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
          </select>
        </Field>
        <Field label={tr("Useful life (years)", "ອາຍຸການໃຊ້ (ປີ)")}>
          <input type="number" min={1} max={100} value={life} onChange={(e) => setLife(e.target.value)} />
        </Field>
      </div>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
        <button type="button" className="submit-btn" disabled={!(Number(life) > 0) || cap.isPending} onClick={save}>{tr("Capitalise", "ປ່ຽນເປັນຊັບສິນ")}</button>
      </div>
    </div>
  );
}

function NewProject({ onDone }: { onDone: () => void }) {
  const dlg = useDialogs();
  const create = useCreateProject();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [budget, setBudget] = useState("");
  const [prop, setProp] = useState("");
  async function save() {
    try {
      await create.mutateAsync({ name, description: desc, budget: Number(budget), property_id: prop });
      onDone();
      dlg.success(tr("Project created", "ສ້າງໂຄງການແລ້ວ"), name);
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <Field label={tr("Project name", "ຊື່ໂຄງການ")}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("e.g. New Villa Wing", "ເຊັ່ນ ຕຶກວິລລາໃໝ່")} autoFocus />
      </Field>
      <Field label={tr("Description", "ລາຍລະອຽດ")}>
        <input value={desc} onChange={(e) => setDesc(e.target.value)} />
      </Field>
      <div className="land-row">
        <Field label={tr("Budget (₭)", "ງົບປະມານ (₭)")}>
          <input type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} />
        </Field>
        <Field label={tr("Property", "ຣີສອດ")}>
          <PropSelect value={prop} onChange={setProp} allLabel={tr("Where I signed in", "ຣີສອດທີ່ເຂົ້າລະບົບ")} />
        </Field>
      </div>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
        <button type="button" className="submit-btn" disabled={!name.trim() || !(Number(budget) > 0) || create.isPending} onClick={save}>{tr("Create project", "ສ້າງໂຄງການ")}</button>
      </div>
    </div>
  );
}
