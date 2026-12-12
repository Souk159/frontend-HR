"use client";

import Link from "next/link";
import { NavIcon } from "@/features/hr/NavIcon";
import { DataState } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak } from "@/lib/format";
import { useFnbDash, useMgrDashboard } from "@/features/outlets/api";
import { KpiCard } from "@/features/finance/components";
import { ReadinessCard } from "@/features/admin/Readiness";

type Item = { key: string; icon: string; tone: "warn" | "low" | "info"; title: string; sub: string; href: string; action: string };

/** v249 Cashier / F&B Manager dashboard: today at the tills — what needs your sign-off, and where the cash is. */
export default function OutletsDashboard() {
  const d = useMgrDashboard();
  const role = d.data?.role ?? "";
  const fnbView = !!d.data && role !== "cashier_manager";
  const fb = useFnbDash();
  const f = fnbView ? fb.data : undefined;
  const items: Item[] = [];
  const cash = d.data?.cash ?? {};
  if (d.data?.approvals) items.push({ key: "ap", icon: "/outlets/approvals", tone: "warn", title: tr(`${d.data.approvals} bill correction(s) to decide`, `${d.data.approvals} ຄຳຂໍແກ້ບິນ ລໍຖ້າຕັດສິນ`), sub: tr("From Sell history at the tills", "ຈາກປະຫວັດການຂາຍຢູ່ເຄື່ອງຂາຍ"), href: "/outlets/approvals", action: tr("Review", "ກວດ") });
  if (cash.staff && role !== "cashier_manager") items.push({ key: "cs", icon: "/outlets/cash", tone: "warn", title: tr(`${cash.staff.count} shift close(s) waiting for the F&B Manager`, `${cash.staff.count} ການປິດກະ ລໍຖ້າຜູ້ຈັດການ F&B`), sub: lak(cash.staff.amount), href: "/outlets/cash", action: tr("Accept", "ຮັບ") });
  if (cash.to_cm && role !== "fnb_manager") items.push({ key: "cm", icon: "/outlets/cash", tone: "warn", title: tr(`${cash.to_cm.count} cash handover(s) waiting for the Cashier Manager`, `${cash.to_cm.count} ເງິນສົດ ລໍຖ້າຫົວໜ້າແຄັດເຊຍຮັບ`), sub: lak(cash.to_cm.amount), href: "/outlets/cash", action: tr("Accept", "ຮັບ") });
  if (cash.cm && role !== "fnb_manager") items.push({ key: "oh", icon: "/outlets/cash", tone: "info", title: tr(`${lak(cash.cm.amount)} on hand — hand it to the CFO`, `ມີເງິນສົດ ${lak(cash.cm.amount)} — ສົ່ງໃຫ້ CFO`), sub: tr(`${cash.cm.count} handover(s)`, `${cash.cm.count} ລາຍການ`), href: "/outlets/cash", action: tr("Hand over", "ສົ່ງມອບ") });
  if (cash.fnb && role !== "cashier_manager") items.push({ key: "fb", icon: "/outlets/cash", tone: "info", title: tr(`${lak(cash.fnb.amount)} with the F&B Manager — send it on`, `${lak(cash.fnb.amount)} ຢູ່ກັບ F&B — ສົ່ງຕໍ່`), sub: tr("To the Cashier Manager", "ໃຫ້ຫົວໜ້າແຄັດເຊຍ"), href: "/outlets/cash", action: tr("Send", "ສົ່ງ") });
  if (f?.pending_requests) items.push({ key: "rq", icon: "/outlets/menu", tone: "info", title: tr(`${f.pending_requests} menu / table request(s) waiting for approval`, `${f.pending_requests} ຄຳຂໍເມນູ / ໂຕະ ລໍຖ້າອະນຸມັດ`), sub: tr("New items, add-ons, recipes, tables", "ເມນູໃໝ່, ຕົວເລືອກເສີມ, ສູດ, ໂຕະ"), href: "/outlets/menu?tab=status", action: tr("View", "ເບິ່ງ") });
  if (f?.stopped) items.push({ key: "st", icon: "/outlets/menu", tone: "info", title: tr(`${f.stopped} menu item(s) out of order today`, `${f.stopped} ເມນູໝົດມື້ນີ້`), sub: tr("Set by the kitchen", "ຄົວເປັນຜູ້ຕັ້ງ"), href: "/outlets/menu?tab=list", action: tr("View", "ເບິ່ງ") });
  if (f?.high_food_cost.length) items.push({ key: "fc", icon: "/outlets/recipe", tone: "low", title: tr(`Food cost above 35% on ${f.high_food_cost.join(", ")}`, `ຕົ້ນທຶນອາຫານເກີນ 35%: ${f.high_food_cost.join(", ")}`), sub: tr("Check the recipe or the price", "ກວດສູດ ຫຼື ລາຄາ"), href: "/outlets/recipe", action: tr("Open", "ເປີດ") });
  const onHand = (cash.cm?.amount ?? 0) + (cash.fnb?.amount ?? 0);
  return (
    <div className="subview dash">
      <DataState loading={d.isLoading} error={d.error}>
        {d.data && (
          <>
            <div className="kpi-row">
              <KpiCard dark label={tr("Sales today", "ຍອດຂາຍມື້ນີ້")} value={lak(d.data.sales_today)} sub={tr(`${d.data.bills_today} bills`, `${d.data.bills_today} ບິນ`)} />
              <KpiCard label={tr("Open tables", "ໂຕະທີ່ເປີດຢູ່")} value={d.data.open_tables} sub={tr("Across all outlets", "ທຸກຈຸດຂາຍ")} />
              <Link href="/outlets/approvals" className="kpi-link"><KpiCard tone="clay" label={tr("Approvals waiting", "ລໍຖ້າອະນຸມັດ")} value={d.data.approvals} sub={tr("Bill corrections", "ການແກ້ບິນ")} /></Link>
              <Link href="/outlets/cash" className="kpi-link"><KpiCard tone="gold" label={tr("Cash on hand", "ເງິນສົດຢູ່ໃນມື")} value={lak(onHand)} sub={tr("Waiting to go on to the CFO", "ລໍຖ້າສົ່ງໃຫ້ CFO")} /></Link>
            </div>
            <ReadinessCard onlyIssues />
            {f && (
              <div className="kpi-row">
                <KpiCard label={tr("Covers served", "ແຂກທີ່ບໍລິການ")} value={f.covers} sub={tr("Guests today", "ແຂກມື້ນີ້")} />
                <KpiCard tone="clay" label={tr("Discounts given", "ສ່ວນຫຼຸດທີ່ໃຫ້")} value={lak(f.discounts)} sub={tr("Today", "ມື້ນີ້")} />
                {(["new", "prep", "ready"] as const).map((k) => (
                  <KpiCard key={k} tone={k === "new" ? "clay" : k === "prep" ? "gold" : "moss"}
                    label={{ new: tr("New kitchen tickets", "ບິນຄົວໃໝ່"), prep: tr("Preparing", "ກຳລັງແຕ່ງ"), ready: tr("Ready for pickup", "ພ້ອມເສີບ") }[k]}
                    value={f.kitchen[k]?.length ?? 0} sub={[...new Set(f.kitchen[k] ?? [])].join(", ") || "—"} />
                ))}
              </div>
            )}
            <div className="dash-grid">
              <div className="card">
                <h3 className="dash-h">{tr("Waiting for you", "ລໍຖ້າເຈົ້າ")} <span>{tr(`${items.length} items`, `${items.length} ລາຍການ`)}</span></h3>
                {items.length === 0 && <p className="empty">{tr("Nothing waiting — all caught up.", "ບໍ່ມີຫຍັງຄ້າງ.")}</p>}
                <ul className="attn-list">
                  {items.map((it) => (
                    <li key={it.key}>
                      <span className={`attn-icon ${it.tone}`} aria-hidden><NavIcon name={it.icon} /></span>
                      <div className="attn-text"><b>{it.title}</b><span>{it.sub}</span></div>
                      <Link href={it.href} className="attn-btn">{it.action} →</Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="card">
                <h3 className="dash-h">{tr("Sales today by outlet", "ຍອດຂາຍມື້ນີ້ຕາມຈຸດ")}</h3>
                {d.data.by_outlet.length === 0 && <p className="empty">{tr("No sales yet today.", "ມື້ນີ້ຍັງບໍ່ມີການຂາຍ.")}</p>}
                {d.data.by_outlet.map((o) => (
                  <div key={o.outlet} className="fin-bar-row">
                    <div><b>{o.outlet}</b><span className="mono">{lak(o.total)} · {o.bills}</span></div>
                    <div className="fin-bar"><i style={{ width: `${(o.total / Math.max(1, d.data!.sales_today)) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </DataState>
    </div>
  );
}
