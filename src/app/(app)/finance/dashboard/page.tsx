"use client";

import Link from "next/link";
import { useState } from "react";
import { NavIcon } from "@/features/hr/NavIcon";
import { DataState, Field } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, fmtMonth, lak, thisMonth } from "@/lib/format";
import { useCosts, useFinDashboard, useRevenue } from "@/features/finance/api";
import { KpiCard, PropertySelect, pct } from "@/features/finance/components";

type Item = { key: string; icon: string; tone: "warn" | "low" | "info"; title: string; sub: string; href: string; action: string };

/** v249 Finance dashboard: the month's headline numbers, what is waiting, quick entry, latest entries. */
export default function FinanceDashboard() {
  const [month, setMonth] = useState(thisMonth());
  const [prop, setProp] = useState("");
  const d = useFinDashboard(month, prop || undefined);
  const costs = useCosts({ month, property_id: prop || undefined });
  const rev = useRevenue({ month, property_id: prop || undefined });
  const t = d.data?.totals;

  const items: Item[] = [];
  if (d.data?.cost_messages.count)
    items.push({
      key: "cm",
      icon: "/finance/costs",
      tone: "warn",
      title: tr(`${d.data.cost_messages.count} cost message(s) waiting to be added`, `ຂໍ້ຄວາມຕົ້ນທຶນ ${d.data.cost_messages.count} ລາຍການ ລໍຖ້າບັນທຶກ`),
      sub: `HR / ${tr("Inventory", "ສາງ")} · ${lak(d.data.cost_messages.amount)}`,
      href: "/finance/costs?tab=msg",
      action: tr("Add", "ບັນທຶກ"),
    });
  if (d.data?.revenue_messages.count)
    items.push({
      key: "rm",
      icon: "/finance/revenue",
      tone: "warn",
      title: tr(`${d.data.revenue_messages.count} revenue message(s) waiting to be added`, `ຂໍ້ຄວາມລາຍຮັບ ${d.data.revenue_messages.count} ລາຍການ ລໍຖ້າບັນທຶກ`),
      sub: `${tr("Cashier Manager / F&B / Front Office", "ຫົວໜ້າແຄັດເຊຍ / F&B / ຕ້ອນຮັບ")} · ${lak(d.data.revenue_messages.amount)}`,
      href: "/finance/revenue?tab=msg",
      action: tr("Add", "ບັນທຶກ"),
    });
  if (d.data?.last_month_ready)
    items.push({
      key: "close",
      icon: "/finance/close",
      tone: "info",
      title: tr(`${fmtMonth(d.data.last_month)} is ready to close`, `${fmtMonth(d.data.last_month)} ພ້ອມປິດບັນຊີແລ້ວ`),
      sub: tr("Ask the COO / CEO to sign it off and lock the books", "ຂໍ COO / CEO ເຊັນ ເພື່ອລັອກບັນຊີ"),
      href: "/finance/close",
      action: tr("Close", "ປິດ"),
    });
  if (d.data?.periods_waiting)
    items.push({
      key: "wait",
      icon: "/finance/close",
      tone: "info",
      title: tr(`${d.data.periods_waiting} month(s) waiting for COO / CEO sign-off`, `${d.data.periods_waiting} ເດືອນ ລໍຖ້າ COO / CEO ເຊັນ`),
      sub: tr("Nothing more to do on your side", "ທາງບັນຊີບໍ່ຕ້ອງເຮັດຫຍັງເພີ່ມ"),
      href: "/finance/close",
      action: tr("Open", "ເປີດ"),
    });

  const latest = [
    ...(costs.data ?? []).map((c) => ({ key: c.id, date: c.date, what: c.line, sub: c.supplier, amount: c.amount, rev: false })),
    ...(rev.data ?? []).map((r) => ({ key: r.id, date: r.date, what: r.line, sub: r.description, amount: r.amount, rev: true })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  return (
    <div className="subview dash">
      <div className="land-row">
        <Field label={tr("Month", "ເດືອນ")}>
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </Field>
        <Field label={tr("Property", "ຣີສອດ")}>
          <PropertySelect value={prop} onChange={setProp} />
        </Field>
      </div>
      <DataState loading={d.isLoading} error={d.error}>
        {t && (
          <>
            <div className="kpi-row">
              <Link href="/finance/income" className="kpi-link">
                <KpiCard dark label={tr("Total revenue", "ລາຍຮັບທັງໝົດ")} value={lak(t.rev)} sub={fmtMonth(month)} />
              </Link>
              <Link href="/finance/income" className="kpi-link">
                <KpiCard tone="moss" label={tr("Gross operating profit", "ກຳໄລຂັ້ນຕົ້ນ")} value={lak(t.gop)} sub={tr(`${pct(t.gop, t.rev)} of revenue`, `${pct(t.gop, t.rev)} ຂອງລາຍຮັບ`)} />
              </Link>
              <Link href="/finance/income" className="kpi-link">
                <KpiCard tone="gold" label={tr("Net income", "ກຳໄລສຸດທິ")} value={lak(t.net)} sub={tr(`${pct(t.net, t.rev)} of revenue`, `${pct(t.net, t.rev)} ຂອງລາຍຮັບ`)} />
              </Link>
              <Link href="/finance/costs?tab=hist" className="kpi-link">
                <KpiCard tone="clay" label={tr("Costs this month", "ຕົ້ນທຶນເດືອນນີ້")} value={lak(t.cogs + t.oh)} sub={tr(`COGS ${pct(t.cogs, t.rev)} · overheads ${pct(t.oh, t.rev)}`, `ຕົ້ນທຶນຂາຍ ${pct(t.cogs, t.rev)} · ບໍລິຫານ ${pct(t.oh, t.rev)}`)} />
              </Link>
            </div>

            <div className="dash-grid">
              <div className="card">
                <h3 className="dash-h">
                  {tr("Needs your attention", "ສິ່ງທີ່ຕ້ອງເຮັດ")} <span>{tr(`${items.length} items`, `${items.length} ລາຍການ`)}</span>
                </h3>
                {items.length === 0 && <p className="empty">{tr("All caught up.", "ຮຽບຮ້ອຍໝົດແລ້ວ.")}</p>}
                <ul className="attn-list">
                  {items.map((it) => (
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
              <div className="dash-side">
                <div className="card">
                  <h3 className="dash-h">{tr("Record something", "ບັນທຶກ")}</h3>
                  <div className="fin-quick">
                    <Link href="/finance/costs">
                      <NavIcon name="/finance/costs" />
                      <b>{tr("Add a cost", "ເພີ່ມຕົ້ນທຶນ")}</b>
                      <span>{tr("Supplier invoice", "ໃບແຈ້ງໜີ້ຜູ້ສະໜອງ")}</span>
                    </Link>
                    <Link href="/finance/revenue">
                      <NavIcon name="/finance/revenue" />
                      <b>{tr("Add revenue", "ເພີ່ມລາຍຮັບ")}</b>
                      <span>{tr("Not from the tills", "ທີ່ບໍ່ຜ່ານເຄື່ອງຂາຍ")}</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <div className="dash-grid" style={{ marginTop: 16 }}>
              <div className="card">
                <h3 className="dash-h">{tr("Where revenue comes from", "ລາຍຮັບມາຈາກໃສ")}</h3>
                {d.data!.revenue_by_section.map((s) => (
                  <div key={s.title} className="fin-bar-row">
                    <div>
                      <b>{s.title}</b>
                      <span className="mono">
                        {lak(s.total)} · {pct(s.total, t.rev)}
                      </span>
                    </div>
                    <div className="fin-bar">
                      <i style={{ width: `${t.rev ? Math.max(0, Math.min(100, (s.total / t.rev) * 100)) : 0}%` }} />
                    </div>
                  </div>
                ))}
                <p className="hint">
                  {tr(`Cost of goods sold ${pct(t.cogs, t.rev)} · Overheads ${pct(t.oh, t.rev)} · EBITDA ${pct(t.ebitda, t.rev)}`, `ຕົ້ນທຶນຂາຍ ${pct(t.cogs, t.rev)} · ບໍລິຫານ ${pct(t.oh, t.rev)} · EBITDA ${pct(t.ebitda, t.rev)}`)}
                </p>
              </div>
              <div className="card">
                <h3 className="dash-h">
                  {tr("Latest entries", "ການບັນທຶກລ່າສຸດ")}
                  <Link href="/finance/costs?tab=hist" className="attn-btn">
                    {tr("All costs", "ຕົ້ນທຶນທັງໝົດ")} →
                  </Link>
                </h3>
                {latest.length === 0 && <p className="empty">{tr("Nothing recorded this month yet.", "ເດືອນນີ້ຍັງບໍ່ມີການບັນທຶກ.")}</p>}
                <ul className="fin-latest">
                  {latest.map((e) => (
                    <li key={e.key}>
                      <span className="c-soft">{fmtDate(e.date)}</span>
                      <div>
                        <b>
                          {e.what}
                          {e.rev && <span className="tag-ok">{tr("Revenue", "ລາຍຮັບ")}</span>}
                        </b>
                        <span className="c-soft">{e.sub}</span>
                      </div>
                      <span className="mono">{lak(e.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}
      </DataState>
    </div>
  );
}
