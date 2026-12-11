"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak, thisMonth } from "@/lib/format";
import { useCredit, useRevenue, useSales } from "@/features/finance/api";
import { KpiCard, Tabs } from "@/features/finance/components";

const lastDay = (ym: string) => { const [y, m] = ym.split("-").map(Number); return `${ym}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`; };

/** v249 CFO — Money received: guest sales at the outlets and revenue entered directly, by month or year. */
export default function CfoReceivedPage() {
  const [by, setBy] = useState<"month" | "year">("month");
  const [month, setMonth] = useState(thisMonth());
  const [year, setYear] = useState(thisMonth().slice(0, 4));
  const [src, setSrc] = useState<"all" | "sales" | "entries">("all");
  const from = by === "month" ? `${month}-01` : `${year}-01-01`;
  const to = by === "month" ? lastDay(month) : `${year}-12-31`;
  const sales = useSales({ from, to });
  const rev = useRevenue({ from, to });
  const credit = useCredit();
  const rows = [
    ...(src !== "entries" ? (sales.data ?? []).map((s) => ({ key: s.id, date: s.closed_at.slice(0, 10), src: tr(`Guest sale · ${s.outlet}`, `ຂາຍໃຫ້ແຂກ · ${s.outlet}`), desc: `${s.bill_no}${s.table ? ` · ${s.table}` : ""}`, amount: s.total })) : []),
    ...(src !== "sales" ? (rev.data ?? []).map((r) => ({ key: r.id, date: r.date, src: tr(`Revenue entry · ${r.section}`, `ບັນທຶກລາຍຮັບ · ${r.section}`), desc: `${r.line}${r.description ? ` — ${r.description}` : ""}`, amount: r.amount })) : []),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const owing = (credit.data ?? []).filter((c) => c.bills.length);
  return (
    <div className="subview">
      <Lede>{tr("Every revenue on record — guest sales at the outlets and revenue entered directly, cash and transfer together.", "ລາຍຮັບທັງໝົດ — ຂາຍໃຫ້ແຂກຢູ່ຈຸດຂາຍ ແລະ ລາຍຮັບທີ່ບັນທຶກເອງ, ທັງເງິນສົດ ແລະ ໂອນ.")}</Lede>
      <div className="land-row">
        <Field label={tr("View by", "ເບິ່ງຕາມ")}><select value={by} onChange={(e) => setBy(e.target.value as "month" | "year")}><option value="month">{tr("Month", "ເດືອນ")}</option><option value="year">{tr("Year", "ປີ")}</option></select></Field>
        {by === "month" ? <Field label={tr("Month", "ເດືອນ")}><input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></Field> : <Field label={tr("Year", "ປີ")}><input type="number" value={year} onChange={(e) => setYear(e.target.value)} /></Field>}
      </div>
      <Tabs value={src} onChange={setSrc} items={[["all", tr("All", "ທັງໝົດ")], ["sales", tr("Guest sales", "ຂາຍໃຫ້ແຂກ")], ["entries", tr("Revenue entries", "ລາຍຮັບທີ່ບັນທຶກ")]]} />
      <div className="kpi-row" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
        <KpiCard dark label={tr("Total received this period", "ຮັບທັງໝົດໃນຊ່ວງນີ້")} value={lak(rows.reduce((s, r) => s + r.amount, 0))} sub={tr(`${rows.length} record(s)`, `${rows.length} ລາຍການ`)} />
        <KpiCard tone="clay" label={tr("Credit companies still owe", "ບໍລິສັດຍັງຕິດໜີ້")} value={lak(owing.reduce((s, c) => s + c.owed, 0))} sub={tr(`${owing.length} companies`, `${owing.length} ບໍລິສັດ`)} />
      </div>
      <DataState loading={sales.isLoading || rev.isLoading} error={sales.error || rev.error}>
        <Table head={[tr("Date", "ວັນທີ"), tr("Source", "ທີ່ມາ"), tr("Description", "ລາຍລະອຽດ"), tr("Amount", "ຈຳນວນເງິນ")]}>
          {rows.length === 0 && <EmptyRow cols={4}>{tr("Nothing received in this period.", "ບໍ່ມີລາຍຮັບໃນຊ່ວງນີ້.")}</EmptyRow>}
          {rows.map((r) => <tr key={r.key}><td>{fmtDate(r.date)}</td><td>{r.src}</td><td>{r.desc}</td><td className="mono">{lak(r.amount)}</td></tr>)}
        </Table>
      </DataState>
    </div>
  );
}
