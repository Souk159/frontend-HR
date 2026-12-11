"use client";

import Link from "next/link";
import { NavIcon } from "@/features/hr/NavIcon";
import { DataState, Lede } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtMonth, lak, thisMonth } from "@/lib/format";
import { useBillRequests, useCredit, useFinDashboard } from "@/features/finance/api";
import { KpiCard, pct } from "@/features/finance/components";
import { useBills } from "@/features/inventory/api";
import { useCfoCash } from "@/features/outlets/api";

type Todo = { key: string; icon: string; tone: "warn" | "low" | "info"; title: string; sub: string; href: string; action: string };

/** v249 cfo-dash: the money across the group — profit this month, who owes us, what we owe suppliers, cash to count. */
export default function CfoDashboard() {
  const month = thisMonth();
  const d = useFinDashboard(month);
  const credit = useCredit();
  const bills = useBills({ owed: true }, "/fin/cfo/bills");
  const cash = useCfoCash();
  const breq = useBillRequests("pending");
  const t = d.data?.totals;

  const owedUs = (credit.data ?? []).reduce((a, c) => a + (c.owed || 0), 0);
  const owe = (bills.data ?? []).filter((b) => b.status === "owed");
  const oweAmt = owe.reduce((a, b) => a + b.total, 0);
  const toCount = (cash.data ?? []).filter((h) => h.counted == null);
  const countAmt = toCount.reduce((a, h) => a + h.amount, 0);
  const overdue = (credit.data ?? []).filter((c) => c.overdue);
  const pendingReq = (breq.data ?? []).length;

  const todos: Todo[] = [];
  if (owe.length)
    todos.push({ key: "bills", icon: "/finance/cfo-bills", tone: "warn", title: tr(`${owe.length} credit bill(s) owed to suppliers`, `ບິນສິນເຊື່ອ ${owe.length} ໃບ ຄ້າງຈ່າຍຜູ້ສະໜອງ`), sub: lak(oweAmt), href: "/finance/cfo-bills", action: tr("Pay", "ຈ່າຍ") });
  if (toCount.length)
    todos.push({ key: "cash", icon: "/finance/cfo-cash", tone: "warn", title: tr(`${toCount.length} cash handover(s) to count`, `ເງິນສົດ ${toCount.length} ຊຸດ ລໍຖ້ານັບ`), sub: lak(countAmt), href: "/finance/cfo-cash", action: tr("Count", "ນັບ") });
  if (overdue.length)
    todos.push({ key: "credit", icon: "/finance/credit", tone: "warn", title: tr(`${overdue.length} compan${overdue.length > 1 ? "ies" : "y"} overdue`, `${overdue.length} ບໍລິສັດ ກາຍກຳນົດຈ່າຍ`), sub: overdue.map((c) => c.name).join(", "), href: "/finance/credit", action: tr("Chase", "ຕິດຕາມ") });
  if (pendingReq)
    todos.push({ key: "breq", icon: "/finance/bill-requests", tone: "info", title: tr(`${pendingReq} bill change request(s) pending`, `ຄຳຂໍແກ້ບິນ ${pendingReq} ລາຍການ ລໍຖ້າ`), sub: tr("Decided by F&B / Cashier Manager", "ຕັດສິນໂດຍ F&B / ຫົວໜ້າແຄັດເຊຍ"), href: "/finance/bill-requests", action: tr("View", "ເບິ່ງ") });
  if (d.data?.last_month_ready)
    todos.push({ key: "close", icon: "/finance/close", tone: "info", title: tr(`${fmtMonth(d.data.last_month)} is ready to close`, `${fmtMonth(d.data.last_month)} ພ້ອມປິດບັນຊີ`), sub: tr("Ask the Accountant to request it", "ໃຫ້ບັນຊີສົ່ງຄຳຂໍປິດ"), href: "/finance/close", action: tr("Open", "ເປີດ") });

  const loading = d.isLoading || credit.isLoading || bills.isLoading || cash.isLoading;
  return (
    <div className="subview dash">
      <Lede>{tr("The money across the group — profit this month, who owes us, what we owe suppliers, and the cash waiting for you to count.", "ເງິນທັງກຸ່ມ — ກຳໄລເດືອນນີ້, ໃຜຕິດໜີ້ເຮົາ, ເຮົາຕິດໜີ້ຜູ້ສະໜອງເທົ່າໃດ ແລະ ເງິນສົດທີ່ລໍຖ້າເຈົ້ານັບ.")}</Lede>
      <DataState loading={loading} error={d.error || credit.error || bills.error || cash.error}>
        {t && (
          <>
            <div className="kpi-row">
              <Link href="/finance/income" className="kpi-link">
                <KpiCard dark label={tr("Net income MTD", "ກຳໄລສຸດທິ ເດືອນນີ້")} value={lak(t.net)} sub={tr(`${pct(t.net, t.rev)} of revenue`, `${pct(t.net, t.rev)} ຂອງລາຍຮັບ`)} />
              </Link>
              <Link href="/finance/credit" className="kpi-link">
                <KpiCard tone="moss" label={tr("Owed to us", "ລູກໜີ້ (ຕິດໜີ້ເຮົາ)")} value={lak(owedUs)} sub={tr("Company credit", "ສິນເຊື່ອບໍລິສັດ")} />
              </Link>
              <Link href="/finance/cfo-bills" className="kpi-link">
                <KpiCard tone="clay" label={tr("We owe suppliers", "ເຮົາຕິດໜີ້ຜູ້ສະໜອງ")} value={lak(oweAmt)} sub={tr(`${owe.length} credit bill(s)`, `ບິນສິນເຊື່ອ ${owe.length} ໃບ`)} />
              </Link>
              <Link href="/finance/cfo-cash" className="kpi-link">
                <KpiCard tone="gold" label={tr("Cash to count", "ເງິນສົດລໍຖ້ານັບ")} value={lak(countAmt)} sub={tr(`${toCount.length} handover(s)`, `${toCount.length} ຊຸດ`)} />
              </Link>
            </div>
            <div className="dash-grid">
              <div className="card">
                <h3 className="dash-h">
                  {tr("Waiting for you", "ລໍຖ້າເຈົ້າ")} <span>{tr(`${todos.length} items`, `${todos.length} ລາຍການ`)}</span>
                </h3>
                {todos.length === 0 && <p className="empty">{tr("Nothing waiting.", "ບໍ່ມີຫຍັງລໍຖ້າ.")}</p>}
                <ul className="attn-list">
                  {todos.map((it) => (
                    <li key={it.key}>
                      <span className={`attn-icon ${it.tone}`} aria-hidden>
                        <NavIcon name={it.icon} />
                      </span>
                      <div className="attn-text">
                        <b>{it.title}</b>
                        <span>{it.sub}</span>
                      </div>
                      <Link href={it.href} className="attn-btn">
                        {it.action} →
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="card">
                <h3 className="dash-h">{tr(`This month — ${fmtMonth(month)}`, `ເດືອນນີ້ — ${fmtMonth(month)}`)}</h3>
                {(
                  [
                    [tr("Revenue", "ລາຍຮັບ"), t.rev],
                    [tr("Cost of goods sold", "ຕົ້ນທຶນຂາຍ"), t.cogs],
                    [tr("Overheads", "ຄ່າໃຊ້ຈ່າຍບໍລິຫານ"), t.oh],
                    ["EBITDA", t.ebitda],
                    [tr("Depreciation", "ຄ່າຫຼຸ້ຍຫ້ຽນ"), t.dep],
                  ] as [string, number][]
                ).map(([k, v]) => (
                  <div className="stat-row" key={k}>
                    <span>{k}</span>
                    <b className="mono">{lak(v)}</b>
                  </div>
                ))}
                <div className="stat-row">
                  <span>{tr("Net income", "ກຳໄລສຸດທິ")}</span>
                  <b className="mono c-moss">{lak(t.net)}</b>
                </div>
              </div>
            </div>
          </>
        )}
      </DataState>
    </div>
  );
}
