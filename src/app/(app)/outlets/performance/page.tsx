"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak, today } from "@/lib/format";
import { usePerf } from "@/features/outlets/api";

const weekAgo = () => { const d = new Date(); d.setDate(d.getDate() - 6); return d.toLocaleDateString("en-CA", { timeZone: "Asia/Vientiane" }); };

/** v249 Performance: who sells the most, and who completes the tasks their head of department gives them. */
export default function PerformancePage() {
  const [from, setFrom] = useState(weekAgo());
  const [to, setTo] = useState(today());
  const p = usePerf(from, to);
  const max = Math.max(1, ...(p.data?.sales ?? []).map((s) => s.revenue));
  return (
    <div className="subview">
      <Lede>{tr("Who is selling the most and generating the most revenue — and who completes the most tasks assigned on the till's To-do list.", "ໃຜຂາຍໄດ້ຫຼາຍ ແລະ ສ້າງລາຍຮັບຫຼາຍ — ແລະ ໃຜເຮັດວຽກທີ່ມອບໃນລາຍການວຽກຂອງເຄື່ອງຂາຍໄດ້ຫຼາຍ.")}</Lede>
      <div className="land-row">
        <Field label={tr("From", "ຈາກວັນທີ")}><input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} /></Field>
        <Field label={tr("To", "ຫາວັນທີ")}><input type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} /></Field>
      </div>
      <DataState loading={p.isLoading} error={p.error}>
        <div className="dash-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <div className="card">
            <h3 className="dash-h">{tr("Sales & revenue", "ການຂາຍ ແລະ ລາຍຮັບ")}</h3>
            <Table head={[tr("Server", "ຜູ້ບໍລິການ"), tr("Bills", "ບິນ"), "", tr("Revenue", "ລາຍຮັບ")]}>
              {(p.data?.sales ?? []).length === 0 && <EmptyRow cols={4}>{tr("No sales in this period.", "ບໍ່ມີການຂາຍໃນຊ່ວງນີ້.")}</EmptyRow>}
              {(p.data?.sales ?? []).map((s) => (
                <tr key={s.name}><td><b>{s.name}</b></td><td className="mono">{s.bills}</td><td style={{ width: "30%" }}><div className="fin-bar"><i style={{ width: `${(s.revenue / max) * 100}%` }} /></div></td><td className="mono">{lak(s.revenue)}</td></tr>
              ))}
            </Table>
          </div>
          <div className="card">
            <h3 className="dash-h">{tr("Tasks assigned", "ວຽກທີ່ມອບໝາຍ")}</h3>
            <Table head={[tr("Staff", "ພະນັກງານ"), tr("Assigned", "ມອບໝາຍ"), tr("Done", "ສຳເລັດ"), tr("Completion", "ອັດຕາສຳເລັດ")]}>
              {(p.data?.tasks ?? []).length === 0 && <EmptyRow cols={4}>{tr("No tasks assigned in this period.", "ບໍ່ມີວຽກທີ່ມອບໃນຊ່ວງນີ້.")}</EmptyRow>}
              {(p.data?.tasks ?? []).map((t) => (
                <tr key={t.name}><td><b>{t.name}</b></td><td className="mono">{t.assigned}</td><td className="mono">{t.done}</td>
                  <td style={{ minWidth: 140 }}><div className={`fin-bar${t.done / Math.max(1, t.assigned) < 0.6 ? " over" : ""}`}><i style={{ width: `${(t.done / Math.max(1, t.assigned)) * 100}%` }} /></div><span className="hint">{Math.round((t.done / Math.max(1, t.assigned)) * 100)}%</span></td></tr>
              ))}
            </Table>
          </div>
        </div>
      </DataState>
    </div>
  );
}
