"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak, today } from "@/lib/format";
import { useSubmit, useSubmitSheet } from "@/features/outlets/api";
import { Tabs } from "@/features/finance/components";

const weekAgo = () => { const d = new Date(); d.setDate(d.getDate() - 6); return d.toLocaleDateString("en-CA", { timeZone: "Asia/Vientiane" }); };

/** v249 Submit to Accountant: pulled live from the tills — revenue goes to Revenue messages, cost of sales to Cost messages. */
export default function SubmitPage() {
  const [tab, setTab] = useState<"revenue" | "cost">("revenue");
  const [from, setFrom] = useState(weekAgo());
  const [to, setTo] = useState(today());
  const sheet = useSubmitSheet(from, to);
  const submit = useSubmit();
  const dlg = useDialogs();
  const rows = sheet.data?.outlets ?? [];
  const sent = (r: (typeof rows)[number]) => (tab === "revenue" ? r.revenue_sent : r.cost_sent);
  const unsent = rows.filter((r) => !sent(r) && (tab === "revenue" ? r.total > 0 : r.cost > 0));
  async function send(ids: string[]) {
    try {
      const res = await submit.mutateAsync({ kind: tab, from, to, outlet_ids: ids });
      dlg.success(tr("Sent to the Accountant", "ສົ່ງໃຫ້ບັນຊີແລ້ວ"), tr(`${res.sent} outlet(s) — in Finance → ${tab === "revenue" ? "Revenue" : "Cost"} messages.`, `${res.sent} ຈຸດຂາຍ — ຢູ່ ບັນຊີ → ຂໍ້ຄວາມ${tab === "revenue" ? "ລາຍຮັບ" : "ຕົ້ນທຶນ"}.`));
    } catch (e) {
      dlg.error(tr("Could not send", "ສົ່ງບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="subview">
      <Lede>{tr("Pulled live from what the tills sold. Pick the dates, then send — revenue lands in the Accountant's Revenue messages, cost of sales in Cost messages. The same outlet and dates can't be sent twice.", "ດຶງຈາກການຂາຍຂອງເຄື່ອງຂາຍໂດຍກົງ. ເລືອກວັນທີ ແລ້ວສົ່ງ — ລາຍຮັບໄປຢູ່ຂໍ້ຄວາມລາຍຮັບຂອງບັນຊີ, ຕົ້ນທຶນຂາຍໄປຢູ່ຂໍ້ຄວາມຕົ້ນທຶນ. ຈຸດຂາຍ ແລະ ວັນທີດຽວກັນ ສົ່ງຊ້ຳບໍ່ໄດ້.")}</Lede>
      <Tabs value={tab} onChange={setTab} items={[["revenue", tr("Revenue", "ລາຍຮັບ")], ["cost", tr("Cost of sales", "ຕົ້ນທຶນຂາຍ")]]} />
      <div className="land-row">
        <Field label={tr("From", "ຈາກວັນທີ")}><input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} /></Field>
        <Field label={tr("To", "ຫາວັນທີ")}><input type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} /></Field>
      </div>
      {tab === "cost" && <p className="hint">{tr("Goods received into stock are an asset, not a cost — a cost only appears here once something is actually sold (its buying cost, set on the product).", "ສິນຄ້າທີ່ຮັບເຂົ້າສາງ ແມ່ນຊັບສິນ ບໍ່ແມ່ນຕົ້ນທຶນ — ຕົ້ນທຶນຈະມີເມື່ອຂາຍແລ້ວ (ຕົ້ນທຶນຊື້ ທີ່ຕັ້ງຢູ່ສິນຄ້າ).")}</p>}
      <DataState loading={sheet.isLoading} error={sheet.error}>
        <Table head={tab === "revenue"
          ? [tr("Outlet", "ຈຸດຂາຍ"), tr("Cash", "ເງິນສົດ"), tr("Transfer", "ໂອນ"), tr("Credit / room", "ສິນເຊື່ອ / ລົງຫ້ອງ"), tr("Total", "ລວມ"), ""]
          : [tr("Outlet", "ຈຸດຂາຍ"), tr("Items sold", "ລາຍການທີ່ຂາຍ"), tr("Bills", "ບິນ"), tr("Cost of sales", "ຕົ້ນທຶນຂາຍ"), ""]}>
          {rows.length === 0 && <EmptyRow cols={6}>{tr("No sales in these dates.", "ບໍ່ມີການຂາຍໃນຊ່ວງນີ້.")}</EmptyRow>}
          {rows.map((r) => (
            <tr key={r.outlet_id}>
              <td><b>{r.outlet}</b><div className="hint">{r.department}</div></td>
              {tab === "revenue" ? (
                <><td className="mono">{lak(r.cash)}</td><td className="mono">{lak(r.transfer)}</td><td className="mono">{lak(r.credit)}</td><td className="mono"><b>{lak(r.total)}</b></td></>
              ) : (
                <><td className="mono">{r.items}</td><td className="mono">{r.bills}</td><td className="mono"><b>{lak(r.cost)}</b></td></>
              )}
              <td style={{ textAlign: "right" }}>
                {sent(r) ? <span className="tag-ok">{tr("Sent", "ສົ່ງແລ້ວ")}</span> : (tab === "revenue" ? r.total : r.cost) > 0 ? (
                  <button type="button" className="mini-btn" disabled={submit.isPending} onClick={() => send([r.outlet_id])}>{tr("Send", "ສົ່ງ")}</button>
                ) : <span className="c-soft">—</span>}
              </td>
            </tr>
          ))}
        </Table>
        {unsent.length > 1 && (
          <div className="modal-actions">
            <button type="button" className="submit-btn" disabled={submit.isPending} onClick={() => send(unsent.map((r) => r.outlet_id))}>
              {tr(`Send all ${unsent.length} — ${lak(unsent.reduce((s, r) => s + (tab === "revenue" ? r.total : r.cost), 0))}`, `ສົ່ງທັງໝົດ ${unsent.length} — ${lak(unsent.reduce((s, r) => s + (tab === "revenue" ? r.total : r.cost), 0))}`)}
            </button>
          </div>
        )}
      </DataState>
    </div>
  );
}
