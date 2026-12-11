"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate } from "@/lib/format";
import { useAuditAll } from "@/features/executive/api";
import { downloadCSV } from "@/features/finance/components";

const MODULES = () => [
  ["", tr("Everything", "ທັງໝົດ")],
  ["finance", tr("Finance", "ການເງິນ")],
  ["inventory", tr("Inventory", "ສາງ")],
  ["purchasing", tr("Purchasing", "ຈັດຊື້")],
  ["pos", tr("Point of sale & menu", "ເຄື່ອງຂາຍ ແລະ ເມນູ")],
  ["hr", "HR"],
] as const;

/** v249 Audit log: every logged change across the group, newest first. */
export default function ExecAudit() {
  const [mod, setMod] = useState("");
  const a = useAuditAll(mod);
  const rows = a.data ?? [];
  const modName = (m: string) => MODULES().find(([k]) => k === m)?.[1] ?? m;
  return (
    <div className="subview">
      <Lede>{tr("Every change that was logged — who did it, who approved it, and the value before and after.", "ທຸກການປ່ຽນແປງທີ່ບັນທຶກໄວ້ — ໃຜເຮັດ, ໃຜອະນຸມັດ, ຄ່າກ່ອນ ແລະ ຫຼັງ.")}</Lede>
      <div className="land-row">
        <Field label={tr("Department", "ພະແນກ")}>
          <select value={mod} onChange={(e) => setMod(e.target.value)}>
            {MODULES().map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        <button type="button" className="mini-btn" style={{ alignSelf: "flex-end", marginBottom: 12 }} disabled={!rows.length}
          onClick={() => downloadCSV(`audit-${mod || "all"}`, [["When", "Module", "Change", "Before", "After", "By", "Approved by"], ...rows.map((r) => [r.at, r.module, r.action, r.before, r.after, r.by, r.approved_by])])}>
          ⬇ CSV
        </button>
      </div>
      <DataState loading={a.isLoading} error={a.error}>
        <Table head={[tr("When", "ເວລາ"), tr("Department", "ພະແນກ"), tr("Change", "ການປ່ຽນແປງ"), tr("Before", "ກ່ອນ"), tr("After", "ຫຼັງ"), tr("By", "ໂດຍ"), tr("Approved by", "ອະນຸມັດໂດຍ")]}>
          {rows.length === 0 && <EmptyRow cols={7}>{tr("Nothing logged yet.", "ຍັງບໍ່ມີການບັນທຶກ.")}</EmptyRow>}
          {rows.map((r) => (
            <tr key={r.id}>
              <td style={{ whiteSpace: "nowrap" }}>{fmtDate(r.at.slice(0, 10))} <span className="c-soft">{r.at.slice(11, 16)}</span></td>
              <td>{modName(r.module)}</td>
              <td>{r.action}</td>
              <td className="c-soft">{r.before || "—"}</td>
              <td>{r.after || "—"}</td>
              <td>{r.by}</td>
              <td>{r.approved_by || "—"}</td>
            </tr>
          ))}
        </Table>
      </DataState>
    </div>
  );
}
