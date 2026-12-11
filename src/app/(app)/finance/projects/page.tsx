"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak, today } from "@/lib/format";
import { useWorkspaces } from "@/components/shell/WorkspaceShell";
import { useCreateProject, useDeleteProjectCost, useNextNo, useProjectCosts, useProjects, useSaveProjectInvoice, type Project, type ProjectCost } from "@/features/finance/api";
import { PropertySelect, Tabs, pct } from "@/features/finance/components";

type Tab = "add" | "hist";

/** v249 Project cost: invoices tagged to a construction / expansion project, against its budget. */
export default function ProjectsPage() {
  const ws = useWorkspaces();
  const addOnly = !!ws.data?.workspaces.find((w) => w.id === "finance")?.add_only;
  const p = useProjects();
  const [tab, setTab] = useState<Tab>("add");
  const [creating, setCreating] = useState(false);
  const projects = p.data?.projects ?? [];
  return (
    <div className="subview">
      <Lede>
        {tr(
          "Same invoice pattern as Cost entry, but tagged to a construction or expansion project and tracked against its budget. Projects are set up by the GM or COO.",
          "ຄືກັບການບັນທຶກຕົ້ນທຶນ ແຕ່ຕິດກັບໂຄງການກໍ່ສ້າງ ຫຼື ຂະຫຍາຍ ແລະ ທຽບກັບງົບປະມານ. ໂຄງການສ້າງໂດຍ GM ຫຼື COO.",
        )}
      </Lede>
      <DataState loading={p.isLoading} error={p.error}>
        {!addOnly && (
          <div className="fin-projects">
            {projects.map((x) => (
              <ProjectCard key={x.id} p={x} />
            ))}
            {p.data?.can_create && (
              <button type="button" className="card fin-project-new" onClick={() => setCreating(true)}>
                + {tr("New project", "ໂຄງການໃໝ່")}
              </button>
            )}
          </div>
        )}
        {projects.length === 0 ? (
          <p className="empty">{tr("No project yet — the GM or COO sets them up.", "ຍັງບໍ່ມີໂຄງການ — GM ຫຼື COO ເປັນຜູ້ສ້າງ.")}</p>
        ) : (
          <>
            {!addOnly && (
              <Tabs<Tab>
                value={tab}
                onChange={setTab}
                items={[
                  ["add", tr("Add cost", "ເພີ່ມຕົ້ນທຶນ")],
                  ["hist", tr("Cost history", "ປະຫວັດຕົ້ນທຶນ")],
                ]}
              />
            )}
            {addOnly || tab === "add" ? <AddInvoice projects={projects.filter((x) => x.status === "active")} /> : <History projects={projects} />}
          </>
        )}
      </DataState>
      <Modal wide open={creating} onClose={() => setCreating(false)} title={tr("New project", "ໂຄງການໃໝ່")}>
        {creating && <NewProject onDone={() => setCreating(false)} />}
      </Modal>
    </div>
  );
}

function ProjectCard({ p }: { p: Project }) {
  const used = p.budget ? (p.spent / p.budget) * 100 : 0;
  return (
    <div className="card fin-project">
      <div className="fin-card-h">
        <h3>{p.name}</h3>
        <span className="c-soft">{tr(`${pct(p.spent, p.budget)} of budget used`, `ໃຊ້ໄປ ${pct(p.spent, p.budget)} ຂອງງົບ`)}</span>
      </div>
      <div className={`fin-bar${used > 100 ? " over" : used > 80 ? " near" : ""}`}>
        <i style={{ width: `${Math.min(100, used)}%` }} />
      </div>
      <div className="fin-project-foot">
        <span>
          {tr("Spent", "ໃຊ້ແລ້ວ")} <b className="mono">{lak(p.spent)}</b>
        </span>
        <span className="c-soft">
          {tr("Budget", "ງົບປະມານ")} {lak(p.budget)}
        </span>
      </div>
      {(p.property || p.status !== "active") && (
        <p className="hint" style={{ margin: "6px 0 0" }}>
          {p.property}
          {p.status !== "active" && ` · ${tr("Finished", "ສຳເລັດແລ້ວ")}`}
        </p>
      )}
    </div>
  );
}

type Line = { project_id: string; description: string; qty: number; amount: number };

function AddInvoice({ projects }: { projects: Project[] }) {
  const dlg = useDialogs();
  const next = useNextNo("project");
  const save = useSaveProjectInvoice();
  const [supplier, setSupplier] = useState("");
  const [date, setDate] = useState(today());
  const [project, setProject] = useState(projects[0]?.id ?? "");
  const [desc, setDesc] = useState("");
  const [qty, setQty] = useState("1");
  const [amount, setAmount] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const amt = Number(amount);
  const name = (id: string) => projects.find((p) => p.id === id)?.name ?? "";

  async function submit() {
    try {
      const res = await save.mutateAsync({ supplier, date, lines });
      setLines([]);
      setSupplier("");
      dlg.success(tr(`Invoice ${res.no} saved`, `ບັນທຶກໃບ ${res.no} ແລ້ວ`), tr(`${lak(res.total)} logged against the project(s).`, `${lak(res.total)} ລົງໃນໂຄງການແລ້ວ.`));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }

  return (
    <div className="card">
      <div className="land-row">
        <Field label={tr("Invoice no.", "ເລກໃບແຈ້ງໜີ້")} hint={tr("Given when saved", "ອອກໃຫ້ຕອນບັນທຶກ")}>
          <input value={next.data?.no ?? "…"} readOnly />
        </Field>
        <Field label={tr("Supplier / contractor", "ຜູ້ສະໜອງ / ຜູ້ຮັບເໝົາ")} grow={2}>
          <input value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder={tr("e.g. Vientiane Construction Co.", "ເຊັ່ນ ບໍລິສັດກໍ່ສ້າງວຽງຈັນ")} />
        </Field>
        <Field label={tr("Date", "ວັນທີ")}>
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </Field>
      </div>
      <div className="land-row" style={{ alignItems: "flex-end" }}>
        <Field label={tr("Which project?", "ໂຄງການໃດ?")}>
          <select value={project} onChange={(e) => setProject(e.target.value)}>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={tr("Description", "ລາຍລະອຽດ")} grow={2}>
          <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={tr("e.g. Foundation concrete, phase 1", "ເຊັ່ນ ເທຄອນກຣີດຖານ ໄລຍະ 1")} />
        </Field>
        <Field label={tr("Qty", "ຈຳນວນ")} style={{ maxWidth: 90 }}>
          <input type="number" min={0} value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
        <Field label={tr("Amount (₭)", "ຈຳນວນເງິນ (₭)")}>
          <input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <button
          type="button"
          className="add-line-btn"
          style={{ marginBottom: 12 }}
          disabled={!project || !(amt > 0)}
          onClick={() => {
            setLines([...lines, { project_id: project, description: desc.trim(), qty: Number(qty) > 0 ? Number(qty) : 1, amount: amt }]);
            setDesc("");
            setQty("1");
            setAmount("");
          }}
        >
          + {tr("Add line", "ເພີ່ມລາຍການ")}
        </button>
      </div>
      <Table head={[tr("Project", "ໂຄງການ"), tr("Description", "ລາຍລະອຽດ"), tr("Qty", "ຈຳນວນ"), tr("Amount", "ຈຳນວນເງິນ"), ""]}>
        {lines.length === 0 && <EmptyRow cols={5}>{tr("Add the first line above.", "ເພີ່ມລາຍການທຳອິດຂ້າງເທິງ.")}</EmptyRow>}
        {lines.map((l, i) => (
          <tr key={i}>
            <td>{name(l.project_id)}</td>
            <td>{l.description || "—"}</td>
            <td className="mono">{l.qty}</td>
            <td className="mono">{lak(l.amount)}</td>
            <td style={{ textAlign: "right" }}>
              <button type="button" className="mini-btn flag" onClick={() => setLines(lines.filter((_, j) => j !== i))}>
                ✕
              </button>
            </td>
          </tr>
        ))}
      </Table>
      <div className="modal-actions">
        <button type="button" className="submit-btn" disabled={!lines.length || save.isPending} onClick={submit}>
          {tr(`Save invoice — ${lak(lines.reduce((s, l) => s + l.amount, 0))}`, `ບັນທຶກໃບແຈ້ງໜີ້ — ${lak(lines.reduce((s, l) => s + l.amount, 0))}`)}
        </button>
      </div>
    </div>
  );
}

function History({ projects }: { projects: Project[] }) {
  const [project, setProject] = useState("");
  const list = useProjectCosts({ project_id: project || undefined });
  const del = useDeleteProjectCost();
  const dlg = useDialogs();
  async function remove(r: ProjectCost) {
    if (!window.confirm(tr(`Delete ${r.no} — ${r.description} · ${lak(r.amount)}? Logged for the GM / COO.`, `ລຶບ ${r.no} — ${r.description} · ${lak(r.amount)}? ຈະບັນທຶກໃຫ້ GM / COO ເຫັນ.`))) return;
    try {
      await del.mutateAsync(r.id);
    } catch (e) {
      dlg.error(tr("Could not delete", "ລຶບບໍ່ໄດ້"), e);
    }
  }
  return (
    <>
      <div className="land-row">
        <Field label={tr("Project", "ໂຄງການ")}>
          <select value={project} onChange={(e) => setProject(e.target.value)}>
            <option value="">{tr("All projects", "ທຸກໂຄງການ")}</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <DataState loading={list.isLoading} error={list.error}>
        <Table head={[tr("Date", "ວັນທີ"), tr("Invoice", "ເລກໃບ"), tr("Project", "ໂຄງການ"), tr("Supplier", "ຜູ້ສະໜອງ"), tr("Description", "ລາຍລະອຽດ"), tr("Qty", "ຈຳນວນ"), tr("Amount", "ຈຳນວນເງິນ"), ""]}>
          {(list.data ?? []).length === 0 && <EmptyRow cols={8}>{tr("No project costs yet.", "ຍັງບໍ່ມີຕົ້ນທຶນໂຄງການ.")}</EmptyRow>}
          {(list.data ?? []).map((r) => (
            <tr key={r.id}>
              <td style={{ whiteSpace: "nowrap" }}>{fmtDate(r.date)}</td>
              <td className="mono">{r.no}</td>
              <td>{r.project}</td>
              <td>{r.supplier || "—"}</td>
              <td>{r.description}</td>
              <td className="mono">{r.qty}</td>
              <td className="mono">{lak(r.amount)}</td>
              <td style={{ textAlign: "right" }}>
                {r.closed ? (
                  <span className="tag-muted">{tr("Closed", "ປິດແລ້ວ")}</span>
                ) : (
                  <button type="button" className="mini-btn flag" onClick={() => remove(r)}>
                    {tr("Delete", "ລຶບ")}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </DataState>
    </>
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
          <PropertySelect value={prop} onChange={setProp} allLabel={tr("Where I signed in", "ຣີສອດທີ່ເຂົ້າລະບົບ")} />
        </Field>
      </div>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>
          {tr("Cancel", "ຍົກເລີກ")}
        </button>
        <button type="button" className="submit-btn" disabled={!name.trim() || !(Number(budget) > 0) || create.isPending} onClick={save}>
          {tr("Create project", "ສ້າງໂຄງການ")}
        </button>
      </div>
    </div>
  );
}
