"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak, thisMonth } from "@/lib/format";
import { useBills } from "@/features/inventory/api";
import { KpiCard } from "@/features/finance/components";

const lastDay = (ym: string) => { const [y, m] = ym.split("-").map(Number); return `${ym}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`; };

/** v249 CFO — Money spent: every purchasing bill of the month, cash and credit alike (separate from the Income Statement). */
export default function CfoSpentPage() {
  const [month, setMonth] = useState(thisMonth());
  const bills = useBills({ from: `${month}-01`, to: lastDay(month) }, "/fin/cfo/bills");
  const list = bills.data ?? [];
  const sum = (f: (p: string) => boolean) => list.filter((b) => f(b.pay)).reduce((s, b) => s + b.total, 0);
  return (
    <div className="subview">
      <Lede>{tr("Every purchasing bill — cash and credit alike — for the month you pick. Pure spend tracking, separate from the Income Statement.", "ທຸກບິນຈັດຊື້ — ທັງເງິນສົດ ແລະ ສິນເຊື່ອ — ຂອງເດືອນທີ່ເລືອກ. ຕິດຕາມການໃຊ້ຈ່າຍ ແຍກຈາກງົບກຳໄລຂາດທຶນ.")}</Lede>
      <div className="land-row"><Field label={tr("Month", "ເດືອນ")}><input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></Field></div>
      <div className="kpi-row" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <KpiCard dark label={tr("Total spent this month", "ໃຊ້ຈ່າຍທັງໝົດເດືອນນີ້")} value={lak(sum(() => true))} sub={tr(`${list.length} bill(s)`, `${list.length} ບິນ`)} />
        <KpiCard tone="moss" label={tr("Cash / debit", "ເງິນສົດ / ໂອນ")} value={lak(sum((p) => p === "cash"))} />
        <KpiCard tone="clay" label={tr("Credit", "ສິນເຊື່ອ")} value={lak(sum((p) => p === "credit"))} />
      </div>
      <DataState loading={bills.isLoading} error={bills.error}>
        <Table head={[tr("Bill", "ບິນ"), tr("Date", "ວັນທີ"), tr("Supplier", "ຜູ້ສະໜອງ"), tr("Items", "ລາຍການ"), tr("Total", "ລວມ"), tr("Payment", "ການຈ່າຍ")]}>
          {list.length === 0 && <EmptyRow cols={6}>{tr("No bills this month.", "ເດືອນນີ້ບໍ່ມີບິນ.")}</EmptyRow>}
          {list.map((b) => (
            <tr key={b.id}><td className="mono">{b.no}</td><td>{fmtDate(b.date)}</td><td>{b.supplier}</td><td className="hint">{b.items}</td><td className="mono">{lak(b.total)}</td>
              <td>{b.pay === "credit" ? tr("Credit", "ສິນເຊື່ອ") : tr("Cash / debit", "ເງິນສົດ / ໂອນ")}</td></tr>
          ))}
        </Table>
      </DataState>
    </div>
  );
}
