"use client";

import { DataState, EmptyRow, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { KpiCard } from "@/features/finance/components";
import { useFoRevenue, useSendRevenue } from "@/features/frontoffice/api";
import { payLabel } from "@/features/frontoffice/ui";

/** v249 fo-revenue: room payments not yet reported. "Send to Accounting" posts them as one Room revenue message (by payment method) to the accountant and CFO. */
export default function FoRevenue() {
  const r = useFoRevenue();
  const send = useSendRevenue();
  const dlg = useDialogs();
  const rows = r.data ?? [];
  const total = rows.reduce((s, x) => s + x.amount, 0);
  const by = rows.reduce<Record<string, number>>((m, x) => ({ ...m, [x.method]: (m[x.method] ?? 0) + x.amount }), {});
  async function go() {
    if (!window.confirm(tr(`Send ${lak(total)} of room revenue to Accounting?`, `ສົ່ງລາຍຮັບຫ້ອງ ${lak(total)} ໃຫ້ບັນຊີ?`))) return;
    try {
      const x = await send.mutateAsync(undefined);
      dlg.success(tr("Sent to Accounting", "ສົ່ງໃຫ້ບັນຊີແລ້ວ"), `${x.sent} ${tr("payments", "ລາຍການ")} · ${lak(x.amount)}`);
    } catch (e) {
      dlg.error(tr("Could not send", "ສົ່ງບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="subview">
      <Lede>{tr("Room payments taken since the last report. Send them to Accounting — they arrive as one Room revenue message, split by how guests paid.", "ເງິນຄ່າຫ້ອງທີ່ຮັບມາ ຕັ້ງແຕ່ລາຍງານຄັ້ງກ່ອນ. ສົ່ງໃຫ້ບັນຊີ — ຈະໄປເປັນຂໍ້ຄວາມລາຍຮັບຫ້ອງພັກ ແຍກຕາມວິທີຈ່າຍ.")}</Lede>
      <DataState loading={r.isLoading} error={r.error}>
        <div className="kpi-row">
          <KpiCard dark label={tr("Not yet sent", "ຍັງບໍ່ໄດ້ສົ່ງ")} value={lak(total)} sub={`${rows.length} ${tr("payments", "ລາຍການ")}`} />
          {Object.entries(by).map(([m, a]) => <KpiCard key={m} label={payLabel(m)} value={lak(a)} />)}
        </div>
        <Table head={[tr("Date", "ວັນທີ"), tr("Booking", "ການຈອງ"), tr("Room", "ຫ້ອງ"), tr("Paid by", "ຈ່າຍດ້ວຍ"), tr("Amount", "ຈຳນວນ"), tr("Taken by", "ຮັບໂດຍ")]}>
          {rows.length === 0 && <EmptyRow cols={6}>{tr("Everything has been sent.", "ສົ່ງໝົດແລ້ວ.")}</EmptyRow>}
          {rows.map((x) => (
            <tr key={x.id}>
              <td>{fmtDate(x.date)}</td>
              <td>{x.guest}<div className="hint">{x.res_no}</div></td>
              <td>{x.room_no}</td>
              <td>{payLabel(x.method)}{x.company && <div className="hint">{x.company}</div>}</td>
              <td className="mono">{lak(x.amount)}</td>
              <td>{x.by}</td>
            </tr>
          ))}
        </Table>
        <div className="fo-actions" style={{ justifyContent: "flex-end", marginTop: 10 }}>
          <button type="button" className="mini-btn primary" disabled={send.isPending || rows.length === 0} onClick={go}>{tr("📤 Send to Accounting", "📤 ສົ່ງໃຫ້ບັນຊີ")}</button>
        </div>
      </DataState>
    </div>
  );
}
