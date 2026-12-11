"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak, thisMonth, today } from "@/lib/format";
import { useCashTotals } from "@/features/finance/api";
import { KpiCard, PropertySelect, methodLabel, pct } from "@/features/finance/components";

/** v249 Cash vs. transfer: cash has to be counted and handed over; transfers don't. Tills + front desk. */
export default function CashPage() {
  const [from, setFrom] = useState(`${thisMonth()}-01`);
  const [to, setTo] = useState(today());
  const [prop, setProp] = useState("");
  const t = useCashTotals({ from, to, property_id: prop || undefined });
  const rows = t.data ?? [];
  const total = rows.reduce((s, r) => s + r.amount, 0);
  const cash = rows.filter((r) => r.method === "cash").reduce((s, r) => s + r.amount, 0);
  const refunds = rows.filter((r) => r.method === "refund").reduce((s, r) => s + r.amount, 0);
  const comp = rows.filter((r) => r.method === "comp").reduce((s, r) => s + r.amount, 0);
  const transfer = total - cash - refunds - comp;
  return (
    <div className="subview">
      <Lede>
        {tr(
          "Money taken at the tills and the front desk, by how it was paid. Cash has to be physically counted and handed over; transfers (card, QR, room charge, company credit) don't. Refunds given back in cash are shown on their own line.",
          "ເງິນທີ່ຮັບຢູ່ເຄື່ອງຂາຍ ແລະ ພະແນກຕ້ອນຮັບ ແຍກຕາມວິທີຊຳລະ. ເງິນສົດຕ້ອງນັບ ແລະ ສົ່ງມອບ; ເງິນໂອນ (ບັດ, QR, ລົງຫ້ອງ, ສິນເຊື່ອບໍລິສັດ) ບໍ່ຕ້ອງ. ເງິນທີ່ຄືນໃຫ້ແຂກ ສະແດງແຍກແຖວ.",
        )}
      </Lede>
      <div className="land-row">
        <Field label={tr("From", "ຈາກວັນທີ")}><input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} /></Field>
        <Field label={tr("To", "ຫາວັນທີ")}><input type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} /></Field>
        <Field label={tr("Property", "ຣີສອດ")}><PropertySelect value={prop} onChange={setProp} /></Field>
      </div>
      <DataState loading={t.isLoading} error={t.error}>
        <div className="kpi-row" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
          <KpiCard label={tr("Total taken", "ຮັບທັງໝົດ")} value={lak(total)} sub={tr("Tills + front desk, after refunds", "ເຄື່ອງຂາຍ + ຕ້ອນຮັບ, ຫັກເງິນຄືນແລ້ວ")} />
          <KpiCard dark label={tr("Cash", "ເງິນສົດ")} value={lak(cash + refunds)} sub={total ? tr(`${pct(cash + refunds, total)} — count it, then hand it over`, `${pct(cash + refunds, total)} — ນັບແລ້ວສົ່ງມອບ`) : tr("Count it, then hand it over", "ນັບແລ້ວສົ່ງມອບ")} />
          <KpiCard tone="moss" label={tr("Transfers", "ເງິນໂອນ")} value={lak(transfer)} sub={tr("Card · QR · room charge · credit", "ບັດ · QR · ລົງຫ້ອງ · ສິນເຊື່ອ")} />
        </div>
        <div className="card">
          <Table head={[tr("Where", "ບ່ອນຮັບ"), tr("How it was paid", "ວິທີຊຳລະ"), tr("Payments", "ຈຳນວນຄັ້ງ"), tr("Amount", "ຈຳນວນເງິນ"), tr("Share", "ສັດສ່ວນ")]}>
            {rows.length === 0 && <EmptyRow cols={5}>{tr("Nothing taken in this period.", "ບໍ່ມີການຮັບເງິນໃນຊ່ວງນີ້.")}</EmptyRow>}
            {rows.map((r) => (
              <tr key={r.source + r.method}>
                <td>{r.source === "pos" ? tr("Tills (restaurant, bar, shop)", "ເຄື່ອງຂາຍ (ຮ້ານອາຫານ, ບາ, ຮ້ານຄ້າ)") : tr("Front desk (hotel)", "ພະແນກຕ້ອນຮັບ (ໂຮງແຮມ)")}</td>
                <td>{methodLabel(r.method)}</td>
                <td className="mono">{r.count}</td>
                <td className="mono">{lak(r.amount)}</td>
                <td className="mono">{pct(r.amount, total)}</td>
              </tr>
            ))}
          </Table>
          <p className="hint">{tr("The cash handover chain (staff → F&B Manager → Cashier Manager → CFO) comes with the Cashier Manager and CFO pages.", "ຂັ້ນຕອນສົ່ງມອບເງິນສົດ (ພະນັກງານ → ຜູ້ຈັດການ F&B → ຫົວໜ້າແຄັດເຊຍ → CFO) ຈະມາພ້ອມໜ້າຫົວໜ້າແຄັດເຊຍ ແລະ CFO.")}</p>
        </div>
      </DataState>
    </div>
  );
}
