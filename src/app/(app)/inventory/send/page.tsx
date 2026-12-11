"use client";

import { useState } from "react";
import { EmptyRow, Field, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak } from "@/lib/format";
import { useCreateSend, useInvProjects, useInvStructure, useStock } from "@/features/inventory/api";
import { OutletSelect, qty } from "@/features/inventory/components";
import { Tabs } from "@/features/finance/components";

type T = "transfer" | "direct" | "project" | "asset";
type Line = { item_id: string; name: string; unit: string; qty: number; cost: number };

/** v249 Send goods: move stock to another outlet — or take it out because it was used directly, went to a project or became an asset. */
export default function SendPage() {
  const dlg = useDialogs();
  const save = useCreateSend();
  const [type, setType] = useState<T>("transfer");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [project, setProject] = useState("");
  const [line, setLine] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [item, setItem] = useState("");
  const [q, setQ] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const stock = useStock(from || undefined);
  const projects = useInvProjects();
  const structure = useInvStructure();
  const here = (stock.data ?? []).filter((r) => r.outlet_id === from && r.qty > 0);
  const sel = here.find((r) => r.item_id === item);
  const used = (id: string) => lines.filter((l) => l.item_id === id).reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.cost, 0);
  const hint = {
    transfer: tr("Still stock — nothing goes to the Income Statement.", "ຍັງເປັນສະຕັອກ — ບໍ່ເຂົ້າງົບກຳໄລຂາດທຶນ."),
    direct: tr("Leaves stock and waits on “Send cost to Accountant” as a cost under the line you pick.", "ອອກຈາກສະຕັອກ ແລະ ລໍຖ້າຢູ່ໜ້າ “ສົ່ງຕົ້ນທຶນໃຫ້ບັນຊີ” ເປັນຕົ້ນທຶນໃນລາຍການທີ່ເລືອກ."),
    project: tr("Leaves stock and is added to the project's cost.", "ອອກຈາກສະຕັອກ ແລະ ເຂົ້າເປັນຕົ້ນທຶນໂຄງການ."),
    asset: tr("Leaves stock; each unit is registered as an asset (the Accountant can set its useful life).", "ອອກຈາກສະຕັອກ; ແຕ່ລະອັນລົງທະບຽນເປັນຊັບສິນ (ບັນຊີຕັ້ງອາຍຸການໃຊ້ໄດ້)."),
  }[type];
  const ready = from && lines.length && (type !== "transfer" || to) && (type !== "project" || project) && (type !== "direct" || line);

  async function submit() {
    try {
      const res = await save.mutateAsync({
        type, from_outlet: from, to_outlet: type === "transfer" ? to : undefined, project_id: type === "project" ? project : undefined,
        line_id: type === "direct" ? line : undefined, category, note, lines: lines.map((l) => ({ item_id: l.item_id, qty: l.qty })),
      });
      setLines([]);
      setNote("");
      dlg.success(tr(`Done — ${res.no}`, `ສຳເລັດ — ${res.no}`), tr(`${lak(res.total)} moved out of stock → ${res.to}.`, `${lak(res.total)} ອອກຈາກສະຕັອກ → ${res.to}.`));
    } catch (e) {
      dlg.error(tr("Could not send", "ສົ່ງບໍ່ໄດ້"), e);
    }
  }

  return (
    <div className="subview">
      <Lede>{tr("Move stock to another outlet — or take it out of stock because it was used directly, went to a project, or became a fixed asset.", "ຍ້າຍສະຕັອກໄປຈຸດອື່ນ — ຫຼື ເອົາອອກຈາກສະຕັອກ ເພາະໃຊ້ໂດຍກົງ, ໄປໂຄງການ ຫຼື ເປັນຊັບສິນ.")}</Lede>
      <div className="card">
        <Tabs<T> value={type} onChange={(t) => { setType(t); }} items={[["transfer", tr("Transfer to an outlet", "ໂອນໄປຈຸດອື່ນ")], ["direct", tr("Used directly → cost", "ໃຊ້ໂດຍກົງ → ຕົ້ນທຶນ")], ["project", tr("To a project", "ໄປໂຄງການ")], ["asset", tr("To asset register", "ໄປທະບຽນຊັບສິນ")]]} />
        <p className="hint" style={{ marginTop: -8 }}>{hint}</p>
        <div className="land-row">
          <Field label={tr("From", "ຈາກ")} grow={2}><OutletSelect value={from} onChange={(v) => { setFrom(v); setLines([]); setItem(""); }} /></Field>
          {type === "transfer" && <Field label={tr("To", "ໄປ")} grow={2}><OutletSelect value={to} onChange={setTo} exclude={from} /></Field>}
          {type === "project" && (
            <Field label={tr("Project", "ໂຄງການ")} grow={2}>
              <select value={project} onChange={(e) => setProject(e.target.value)}>
                <option value="">{tr("— pick —", "— ເລືອກ —")}</option>
                {(projects.data?.projects ?? []).filter((p) => p.status === "active").map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
          )}
          {type === "direct" && (
            <Field label={tr("Which cost line (as in the Income Statement)?", "ລາຍການຕົ້ນທຶນໃດ (ຕາມງົບກຳໄລຂາດທຶນ)?")} grow={2}>
              <select value={line} onChange={(e) => setLine(e.target.value)}>
                <option value="">{tr("— pick —", "— ເລືອກ —")}</option>
                {(structure.data ?? []).filter((s) => s.kind !== "rev").map((s) => (
                  <optgroup key={s.id} label={s.title}>{s.lines.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</optgroup>
                ))}
              </select>
            </Field>
          )}
          {type === "asset" && <Field label={tr("Asset category", "ປະເພດຊັບສິນ")}><input value={category} onChange={(e) => setCategory(e.target.value)} placeholder={tr("e.g. Furniture", "ເຊັ່ນ ເຟີນິເຈີ")} /></Field>}
          <Field label={tr("Reference note", "ໝາຍເຫດ")} grow={2}><input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </div>
        <div className="land-row" style={{ alignItems: "flex-end" }}>
          <Field label={tr("Item", "ສິນຄ້າ")} grow={3}>
            <select value={item} onChange={(e) => setItem(e.target.value)} disabled={!from}>
              <option value="">{from ? (here.length ? tr("— pick —", "— ເລືອກ —") : tr("Nothing in stock here", "ບ່ອນນີ້ບໍ່ມີສະຕັອກ")) : tr("Pick “From” first", "ເລືອກ “ຈາກ” ກ່ອນ")}</option>
              {here.map((r) => <option key={r.item_id} value={r.item_id}>{r.name} — {qty(r.qty - used(r.item_id))} {r.unit}</option>)}
            </select>
          </Field>
          <Field label={tr("Qty", "ຈຳນວນ")} style={{ maxWidth: 110 }}><input type="number" min={0} value={q} onChange={(e) => setQ(e.target.value)} /></Field>
          <button type="button" className="add-line-btn" style={{ marginBottom: 12 }} disabled={!sel || !(Number(q) > 0) || Number(q) > sel.qty - used(sel.item_id) + 0.0005}
            onClick={() => { if (!sel) return; setLines([...lines, { item_id: sel.item_id, name: sel.name, unit: sel.unit, qty: Number(q), cost: sel.unit_cost }]); setQ(""); setItem(""); }}>
            + {tr("Add", "ເພີ່ມ")}
          </button>
        </div>
        {sel && Number(q) > sel.qty - used(sel.item_id) + 0.0005 && <p className="hint c-clay" style={{ marginTop: -6 }}>{tr(`Only ${qty(sel.qty - used(sel.item_id))} in stock`, `ມີພຽງ ${qty(sel.qty - used(sel.item_id))}`)}</p>}
        <Table head={[tr("Item", "ສິນຄ້າ"), tr("Qty", "ຈຳນວນ"), tr("Cost / unit", "ຕົ້ນທຶນ/ໜ່ວຍ"), tr("Value", "ມູນຄ່າ"), ""]}>
          {lines.length === 0 && <EmptyRow cols={5}>{tr("Add the first item above.", "ເພີ່ມລາຍການທຳອິດຂ້າງເທິງ.")}</EmptyRow>}
          {lines.map((l, i) => (
            <tr key={i}>
              <td><b>{l.name}</b></td><td className="mono">{qty(l.qty)} {l.unit}</td><td className="mono">{lak(l.cost)}</td><td className="mono">{lak(l.qty * l.cost)}</td>
              <td style={{ textAlign: "right" }}><button type="button" className="mini-btn flag" onClick={() => setLines(lines.filter((_, j) => j !== i))}>✕</button></td>
            </tr>
          ))}
          {lines.length > 0 && <tr className="fin-total-row"><td colSpan={3}>{tr("Total", "ລວມ")}</td><td className="mono">{lak(total)}</td><td /></tr>}
        </Table>
        <div className="modal-actions">
          <button type="button" className="submit-btn" disabled={!ready || save.isPending} onClick={submit}>{tr("Submit", "ຢືນຢັນ")}</button>
        </div>
      </div>
    </div>
  );
}
