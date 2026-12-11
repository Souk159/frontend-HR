"use client";

import { useState, type ReactNode } from "react";
import { Field, Modal, Table, EmptyRow, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import {
  useCreateLine,
  useCreateSection,
  useDeleteLine,
  useFinAudit,
  useFinProperties,
  useRenameSection,
  useStructure,
  useUpdateLine,
  type PLSection,
  type SectionKind,
} from "./api";

export const KIND_LABEL: Record<SectionKind, [string, string]> = {
  rev: ["Revenue", "ລາຍຮັບ"],
  cogs: ["Cost of goods sold", "ຕົ້ນທຶນຂາຍ"],
  oh: ["Overheads", "ຄ່າໃຊ້ຈ່າຍບໍລິຫານ"],
};
export const kindLabel = (k: SectionKind) => tr(KIND_LABEL[k][0], KIND_LABEL[k][1]);

/** "12.5%" of a base, "—" when there is no base */
export const pct = (v: number, base: number) => (base ? `${((v / base) * 100).toFixed(1)}%` : "—");

export function KpiCard({ label, value, sub, dark, tone }: { label: ReactNode; value: ReactNode; sub?: ReactNode; dark?: boolean; tone?: "moss" | "gold" | "clay" }) {
  return (
    <div className={`kpi-card${dark ? " dark" : ""}${tone ? ` kpi-${tone}` : ""}`}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-val">{value}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}

/** Segmented tabs (our .todo-tabs) */
export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, ReactNode][] }) {
  return (
    <div className="todo-tabs fin-tabs">
      {items.map(([v, label]) => (
        <button key={v} type="button" className={v === value ? "active" : ""} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}

/** Resort picker; "" = the whole group */
export function PropertySelect({ value, onChange, allLabel }: { value: string; onChange: (v: string) => void; allLabel?: string }) {
  const props = useFinProperties();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{allLabel ?? tr("All properties (group)", "ທຸກຣີສອດ (ທັງກຸ່ມ)")}</option>
      {props.data?.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
}

/**
 * Header → line picker. Choices come straight from the Income Statement, so
 * a cost or revenue can only ever land on a line that really exists there.
 */
export function LinePicker({
  kinds,
  lineId,
  onChange,
  headerLabel,
  lineLabel,
}: {
  kinds: SectionKind[];
  lineId: string;
  onChange: (lineId: string, name: string) => void;
  headerLabel?: string;
  lineLabel?: string;
}) {
  const st = useStructure();
  const secs = (st.data ?? []).filter((s) => kinds.includes(s.kind));
  const current = secs.find((s) => s.lines.some((l) => l.id === lineId));
  const [picked, setPicked] = useState("");
  const sec = current ?? secs.find((s) => s.id === picked) ?? secs[0];
  return (
    <>
      <Field label={headerLabel ?? tr("Header", "ຫົວຂໍ້")}>
        <select
          value={sec?.id ?? ""}
          onChange={(e) => {
            setPicked(e.target.value);
            const s = secs.find((x) => x.id === e.target.value);
            onChange(s?.lines[0]?.id ?? "", s?.lines[0]?.name ?? "");
          }}
        >
          {secs.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </Field>
      <Field label={lineLabel ?? tr("Line item", "ລາຍການ")}>
        <select value={sec?.lines.some((l) => l.id === lineId) ? lineId : ""} onChange={(e) => onChange(e.target.value, sec?.lines.find((l) => l.id === e.target.value)?.name ?? "")}>
          <option value="" disabled>
            {tr("— pick —", "— ເລືອກ —")}
          </option>
          {sec?.lines.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}

/** Every line of the chosen kinds in one list, for a single select ("Header · line") */
export function lineOptions(secs: PLSection[] | undefined, kinds: SectionKind[]) {
  return (secs ?? []).filter((s) => kinds.includes(s.kind)).flatMap((s) => s.lines.map((l) => ({ id: l.id, label: `${s.title} · ${l.name}`, section: s })));
}

// ── Fix Income Statement: rename / move / remove / create ─────────────────────

type Edit =
  | { what: "line"; sectionId: string; lineId: string; name: string }
  | { what: "header"; sectionId: string; title: string }
  | { what: "new"; mode: "cost" | "revenue" };

export function FixIncomeStatement({ kinds, amounts }: { kinds: SectionKind[]; amounts?: Map<string, number> }) {
  const st = useStructure();
  const dlg = useDialogs();
  const [edit, setEdit] = useState<Edit | null>(null);
  const del = useDeleteLine();
  const secs = (st.data ?? []).filter((s) => kinds.includes(s.kind));
  const groupsShown: [string, PLSection[]][] = kinds.includes("rev") && kinds.length > 1
    ? [
        [tr("Revenue", "ລາຍຮັບ"), secs.filter((s) => s.kind === "rev")],
        [tr("Cost of goods sold & overheads", "ຕົ້ນທຶນຂາຍ ແລະ ຄ່າໃຊ້ຈ່າຍບໍລິຫານ"), secs.filter((s) => s.kind !== "rev")],
      ]
    : [["", secs]];

  async function remove(s: PLSection, lineId: string, name: string) {
    if (!window.confirm(tr(`Remove “${name}” from ${s.title}?`, `ລຶບ “${name}” ອອກຈາກ ${s.title}?`))) return;
    try {
      await del.mutateAsync(lineId);
      dlg.success(tr("Removed", "ລຶບແລ້ວ"), tr(`${name} is no longer in the Income Statement. Logged in the audit log.`, `${name} ບໍ່ຢູ່ໃນງົບກຳໄລຂາດທຶນແລ້ວ. ບັນທຶກໄວ້ໃນບັນທຶກກວດສອບ.`));
    } catch (e) {
      dlg.error(tr("Could not remove", "ລຶບບໍ່ໄດ້"), e);
    }
  }

  return (
    <div className="fin-fix">
      <p className="lede">
        {tr(
          "Every line item currently in the Income Statement, grouped by header. Rename a line, move it under a different header, or remove it. A line that already has entries can be renamed or moved, not removed.",
          "ທຸກລາຍການໃນງົບກຳໄລຂາດທຶນ ຈັດຕາມຫົວຂໍ້. ປ່ຽນຊື່, ຍ້າຍໄປຫົວຂໍ້ອື່ນ ຫຼື ລຶບອອກໄດ້. ລາຍການທີ່ມີການບັນທຶກແລ້ວ ປ່ຽນຊື່ ຫຼື ຍ້າຍໄດ້ ແຕ່ລຶບບໍ່ໄດ້.",
        )}
      </p>
      <div className="land-row" style={{ gap: 8 }}>
        {kinds.some((k) => k !== "rev") && (
          <button type="button" className="submit-btn" onClick={() => setEdit({ what: "new", mode: "cost" })}>
            + {tr("New cost line or header", "ສ້າງລາຍການ ຫຼື ຫົວຂໍ້ຕົ້ນທຶນໃໝ່")}
          </button>
        )}
        {kinds.includes("rev") && (
          <button type="button" className="submit-btn gold" onClick={() => setEdit({ what: "new", mode: "revenue" })}>
            + {tr("New revenue stream or header", "ສ້າງລາຍຮັບ ຫຼື ຫົວຂໍ້ລາຍຮັບໃໝ່")}
          </button>
        )}
      </div>
      {groupsShown.map(([title, list]) => (
        <div key={title}>
          {title && <h3 className="fin-section-t">{title}</h3>}
          {list.map((s) => (
            <div className="card fin-fix-card" key={s.id}>
              <div className="fin-card-h">
                <h3>{s.title}</h3>
                <span className="c-soft">{kindLabel(s.kind)}</span>
                <button type="button" className="mini-btn" onClick={() => setEdit({ what: "header", sectionId: s.id, title: s.title })}>
                  {tr("Rename header", "ປ່ຽນຊື່ຫົວຂໍ້")}
                </button>
              </div>
              <Table head={[tr("Line item", "ລາຍການ"), ...(amounts ? [tr("This month", "ເດືອນນີ້")] : []), ""]}>
                {s.lines.length === 0 && <EmptyRow cols={amounts ? 3 : 2}>{tr("No lines yet.", "ຍັງບໍ່ມີລາຍການ.")}</EmptyRow>}
                {s.lines.map((l) => (
                  <tr key={l.id}>
                    <td>{l.name}</td>
                    {amounts && <td className="mono num">{lak(amounts.get(l.id) ?? 0)}</td>}
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <button type="button" className="mini-btn" onClick={() => setEdit({ what: "line", sectionId: s.id, lineId: l.id, name: l.name })}>
                        {tr("Rename / move", "ປ່ຽນຊື່ / ຍ້າຍ")}
                      </button>
                      <button type="button" className="mini-btn flag" onClick={() => remove(s, l.id, l.name)}>
                        {tr("Remove", "ລຶບ")}
                      </button>
                    </td>
                  </tr>
                ))}
              </Table>
            </div>
          ))}
        </div>
      ))}
      <FixModal edit={edit} secs={st.data ?? []} onClose={() => setEdit(null)} />
      <AuditCard />
    </div>
  );
}

function FixModal({ edit, secs, onClose }: { edit: Edit | null; secs: PLSection[]; onClose: () => void }) {
  return (
    <Modal wide open={!!edit} onClose={onClose} title={edit ? fixTitle(edit) : ""}>
      {edit && <FixForm key={JSON.stringify(edit)} edit={edit} secs={secs} onClose={onClose} />}
    </Modal>
  );
}

const fixTitle = (e: Edit) =>
  e.what === "line"
    ? tr(`Rename or move — ${e.name}`, `ປ່ຽນຊື່ ຫຼື ຍ້າຍ — ${e.name}`)
    : e.what === "header"
      ? tr("Rename header", "ປ່ຽນຊື່ຫົວຂໍ້")
      : e.mode === "cost"
        ? tr("New cost line or header", "ລາຍການ ຫຼື ຫົວຂໍ້ຕົ້ນທຶນໃໝ່")
        : tr("New revenue stream or header", "ລາຍຮັບ ຫຼື ຫົວຂໍ້ລາຍຮັບໃໝ່");

function FixForm({ edit, secs, onClose }: { edit: Edit; secs: PLSection[]; onClose: () => void }) {
  const dlg = useDialogs();
  const updLine = useUpdateLine();
  const renSec = useRenameSection();
  const newLine = useCreateLine();
  const newSec = useCreateSection();
  const own = edit.what === "line" ? secs.find((s) => s.id === edit.sectionId) : undefined;
  const [name, setName] = useState(edit.what === "line" ? edit.name : edit.what === "header" ? edit.title : "");
  const [sectionId, setSectionId] = useState(edit.what === "line" ? edit.sectionId : "");
  const [create, setCreate] = useState<"line" | "header">("line");
  const [kind, setKind] = useState<SectionKind>(edit.what === "new" && edit.mode === "revenue" ? "rev" : "cogs");
  const mode = edit.what === "new" ? edit.mode : own?.kind === "rev" ? "revenue" : "cost";
  const targets = secs.filter((s) => (mode === "revenue" ? s.kind === "rev" : s.kind !== "rev"));
  const busy = updLine.isPending || renSec.isPending || newLine.isPending || newSec.isPending;

  async function save() {
    const n = name.trim();
    if (!n) return;
    try {
      if (edit.what === "line") await updLine.mutateAsync({ id: edit.lineId, name: n, section_id: sectionId });
      else if (edit.what === "header") await renSec.mutateAsync({ id: edit.sectionId, title: n });
      else if (create === "line") await newLine.mutateAsync({ section_id: sectionId || targets[0]?.id, name: n });
      else await newSec.mutateAsync({ kind: mode === "revenue" ? "rev" : kind, title: n });
      onClose();
      dlg.success(tr("Saved", "ບັນທຶກແລ້ວ"), tr("The Income Statement is updated. Logged in the audit log.", "ງົບກຳໄລຂາດທຶນອັບເດດແລ້ວ. ບັນທຶກໄວ້ໃນບັນທຶກກວດສອບ."));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }

  return (
    <div className="modal-form">
      {edit.what === "new" && (
        <Field label={tr("Create", "ສ້າງ")}>
          <select value={create} onChange={(e) => setCreate(e.target.value as "line" | "header")}>
            <option value="line">{tr("A new line item under an existing header", "ລາຍການໃໝ່ ພາຍໃຕ້ຫົວຂໍ້ທີ່ມີແລ້ວ")}</option>
            <option value="header">{tr("A brand new header", "ຫົວຂໍ້ໃໝ່")}</option>
          </select>
        </Field>
      )}
      {(edit.what === "line" || (edit.what === "new" && create === "line")) && (
        <Field label={tr("Under which header", "ຢູ່ພາຍໃຕ້ຫົວຂໍ້ໃດ")}>
          <select value={sectionId || targets[0]?.id || ""} onChange={(e) => setSectionId(e.target.value)}>
            {targets.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </Field>
      )}
      {edit.what === "new" && create === "header" && mode === "cost" && (
        <Field label={tr("Header type", "ປະເພດຫົວຂໍ້")}>
          <select value={kind} onChange={(e) => setKind(e.target.value as SectionKind)}>
            <option value="cogs">{kindLabel("cogs")}</option>
            <option value="oh">{kindLabel("oh")}</option>
          </select>
        </Field>
      )}
      <Field label={tr("Name", "ຊື່")}>
        <input value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder={mode === "cost" ? tr("e.g. Spa consumables", "ເຊັ່ນ ວັດສະດຸສະປາ") : tr("e.g. Spa treatments", "ເຊັ່ນ ບໍລິການສະປາ")} />
      </Field>
      {edit.what === "line" && (
        <p className="hint">{tr("Its entries move with it. Moving onto a line of the same name joins the two.", "ການບັນທຶກທັງໝົດຍ້າຍໄປນຳ. ຖ້າຍ້າຍໄປທັບລາຍການຊື່ດຽວກັນ ຈະລວມເປັນລາຍການດຽວ.")}</p>
      )}
      {edit.what === "new" && <p className="hint">{tr("It starts at ₭ 0 until an amount is entered for it.", "ເລີ່ມຈາກ ₭ 0 ຈົນກວ່າຈະມີການບັນທຶກ.")}</p>}
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onClose}>
          {tr("Cancel", "ຍົກເລີກ")}
        </button>
        <button type="button" className="submit-btn" onClick={save} disabled={busy || !name.trim()}>
          {tr("Save", "ບັນທຶກ")}
        </button>
      </div>
    </div>
  );
}

/** Edits & deletions of saved records — what GM / COO see */
export function AuditCard() {
  const a = useFinAudit();
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="fin-card-h">
        <h3>{tr("Audit log — edits & deletions", "ບັນທຶກກວດສອບ — ການແກ້ໄຂ ແລະ ການລຶບ")}</h3>
        <span className="c-soft">{tr("Seen by GM / COO", "GM / COO ເຫັນ")}</span>
      </div>
      <AuditTable rows={(a.data ?? []).slice(0, 15)} />
    </div>
  );
}

export function AuditTable({ rows }: { rows: { id: number; action: string; before: string; after: string; by: string; at: string }[] }) {
  return (
    <Table head={[tr("When", "ເວລາ"), tr("Change", "ການປ່ຽນແປງ"), tr("Before", "ກ່ອນ"), tr("After", "ຫຼັງ"), tr("By", "ໂດຍ")]}>
      {rows.length === 0 && <EmptyRow cols={5}>{tr("Nothing changed yet.", "ຍັງບໍ່ມີການປ່ຽນແປງ.")}</EmptyRow>}
      {rows.map((r) => (
        <tr key={r.id}>
          <td className="mono" style={{ whiteSpace: "nowrap" }}>
            {fmtDate(r.at.slice(0, 10))} <span className="c-soft">{new Date(r.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Vientiane" })}</span>
          </td>
          <td>{r.action}</td>
          <td className="c-soft">{r.before}</td>
          <td>{r.after}</td>
          <td>{r.by}</td>
        </tr>
      ))}
    </Table>
  );
}

export const sourceLabel = (s: string) =>
  ({
    hr_payroll: tr("HR — Payroll", "HR — ເງິນເດືອນ"),
    part_time: tr("HR — Part-time", "HR — ພາທາມ"),
    inventory: tr("Inventory", "ສາງ"),
    damaged: tr("Inventory — Damaged / expired", "ສາງ — ເສຍຫາຍ / ໝົດອາຍຸ"),
    retail: tr("Cost of goods sold — retail", "ຕົ້ນທຶນສິນຄ້າຂາຍ"),
    fnb_recipe: tr("Cost of goods sold — F&B", "ຕົ້ນທຶນອາຫານ"),
    cashier_manager: tr("Cashier Manager", "ຫົວໜ້າແຄັດເຊຍ"),
    fnb_manager: tr("F&B Manager", "ຜູ້ຈັດການ F&B"),
    front_office: tr("Front Office", "ພະແນກຕ້ອນຮັບ"),
    manual: tr("Entered by hand", "ບັນທຶກເອງ"),
  })[s] ?? s;

export const methodLabel = (m: string) =>
  ({
    cash: tr("Cash", "ເງິນສົດ"),
    card: tr("Card", "ບັດ"),
    qr: tr("QR / Mobile", "QR / ມືຖື"),
    room: tr("Room charge", "ລົງຫ້ອງ"),
    comp: tr("Complimentary", "ບໍລິການຟຣີ"),
    credit: tr("Credit to company", "ສິນເຊື່ອບໍລິສັດ"),
    refund: tr("Refund", "ຄືນເງິນ"),
    transfer: tr("Transfer", "ໂອນ"),
    company: tr("Company", "ບໍລິສັດ"),
  })[m] ?? m;

/** CSV download that opens in Excel (BOM for Lao text) */
export function downloadCSV(name: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => {
    const s = String(c ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Asset categories (the asset register and capitalised projects). */
export const CATEGORIES = ["Kitchen equipment", "Furniture", "Vehicle", "Utility equipment", "IT & electronics", "Building & fixtures"];
export const catLabel = (c: string) =>
  ({
    "Kitchen equipment": tr("Kitchen equipment", "ອຸປະກອນຄົວ"),
    Furniture: tr("Furniture", "ເຟີນິເຈີ"),
    Vehicle: tr("Vehicle", "ພາຫະນະ"),
    "Utility equipment": tr("Utility equipment", "ອຸປະກອນສາທາລະນູປະໂພກ"),
    "IT & electronics": tr("IT & electronics", "ໄອທີ ແລະ ເຄື່ອງໃຊ້ໄຟຟ້າ"),
    "Building & fixtures": tr("Building & fixtures", "ອາຄານ ແລະ ສິ່ງຕິດຕັ້ງ"),
  })[c] ?? c;
