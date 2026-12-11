"use client";

import Link from "next/link";
import { NavIcon } from "@/features/hr/NavIcon";
import { DataState } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak } from "@/lib/format";
import { useInvDashboard } from "@/features/inventory/api";
import { StoreBanner, qty } from "@/features/inventory/components";
import { KpiCard } from "@/features/finance/components";

type Item = { key: string; icon: string; tone: "warn" | "low" | "info"; title: string; sub: string; href: string; action: string };

/** v249 Inventory dashboard: stock value, what needs attention, quick actions, value by outlet. */
export default function InventoryDashboard() {
  const d = useInvDashboard();
  const items: Item[] = [];
  if (d.data) {
    if (d.data.expired) items.push({ key: "exp", icon: "/inventory/expiry", tone: "low", title: tr(`${d.data.expired} batch(es) expired, still on the shelf`, `${d.data.expired} ລາຍການ ໝົດອາຍຸແລ້ວ ຍັງຢູ່ໃນສາງ`), sub: tr("Write them off or give them to staff", "ຕັດອອກ ຫຼື ໃຫ້ພະນັກງານ"), href: "/inventory/expiry", action: tr("Review", "ກວດ") });
    if (d.data.imbalance) items.push({ key: "imb", icon: "/inventory/imbalance", tone: "warn", title: tr(`${d.data.imbalance} count(s) don't match the system`, `${d.data.imbalance} ລາຍການ ນັບແລ້ວບໍ່ກົງລະບົບ`), sub: tr("Balance to the real count or ask why", "ປັບຕາມການນັບ ຫຼື ຖາມເຫດຜົນ"), href: "/inventory/imbalance", action: tr("Check", "ກວດ") });
    if (d.data.costs_waiting.count) items.push({ key: "cost", icon: "/inventory/costs", tone: "warn", title: tr(`${d.data.costs_waiting.count} cost(s) not sent to the Accountant`, `${d.data.costs_waiting.count} ຕົ້ນທຶນ ຍັງບໍ່ສົ່ງໃຫ້ບັນຊີ`), sub: lak(d.data.costs_waiting.amount), href: "/inventory/costs", action: tr("Send", "ສົ່ງ") });
    if (d.data.expiring) items.push({ key: "soon", icon: "/inventory/expiry", tone: "info", title: tr(`${d.data.expiring} batch(es) expire within a month`, `${d.data.expiring} ລາຍການ ຈະໝົດອາຍຸພາຍໃນ 1 ເດືອນ`), sub: tr("Sell or use them first", "ຂາຍ ຫຼື ໃຊ້ກ່ອນ"), href: "/inventory/expiry", action: tr("Open", "ເປີດ") });
    for (const r of d.data.low.slice(0, 5))
      items.push({ key: r.item_id + r.outlet_id, icon: "/inventory/stock", tone: "low", title: tr(`${r.name} is low at ${r.outlet}`, `${r.name} ໃກ້ໝົດ ຢູ່ ${r.outlet}`), sub: tr(`${qty(r.qty)} ${r.unit} left · minimum ${qty(r.min)}`, `ເຫຼືອ ${qty(r.qty)} ${r.unit} · ຂັ້ນຕ່ຳ ${qty(r.min)}`), href: "/inventory/stock", action: tr("Restock", "ເຕີມ") });
  }
  const maxV = Math.max(1, ...(d.data?.by_outlet ?? []).map((x) => x.value));
  return (
    <div className="subview dash">
      <StoreBanner />
      <DataState loading={d.isLoading} error={d.error}>
        {d.data && (
          <>
            <div className="kpi-row">
              <Link href="/inventory/stock" className="kpi-link"><KpiCard dark label={tr("Stock value", "ມູນຄ່າສະຕັອກ")} value={lak(d.data.stock_value)} sub={tr(`${d.data.items} item lines across ${d.data.by_outlet.length} outlets`, `${d.data.items} ລາຍການ ໃນ ${d.data.by_outlet.length} ຈຸດ`)} /></Link>
              <Link href="/inventory/stock" className="kpi-link"><KpiCard tone="clay" label={tr("Low stock", "ໃກ້ໝົດ")} value={d.data.low.length} sub={tr("Below their minimum level", "ຕ່ຳກວ່າຂັ້ນຕ່ຳ")} /></Link>
              <Link href="/inventory/expiry" className="kpi-link"><KpiCard tone="gold" label={tr("Expiring soon", "ໃກ້ໝົດອາຍຸ")} value={d.data.expiring + d.data.expired} sub={tr(`${d.data.expired} already expired`, `${d.data.expired} ໝົດອາຍຸແລ້ວ`)} /></Link>
              <Link href="/inventory/imbalance" className="kpi-link"><KpiCard tone="moss" label={tr("Counts to check", "ການນັບທີ່ຕ້ອງກວດ")} value={d.data.imbalance} sub={tr("Counted ≠ system", "ນັບ ≠ ລະບົບ")} /></Link>
            </div>
            <div className="dash-grid">
              <div className="card">
                <h3 className="dash-h">{tr("Needs your attention", "ສິ່ງທີ່ຕ້ອງເຮັດ")} <span>{tr(`${items.length} items`, `${items.length} ລາຍການ`)}</span></h3>
                {items.length === 0 && <p className="empty">{tr("All caught up.", "ຮຽບຮ້ອຍໝົດແລ້ວ.")}</p>}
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
              <div className="dash-side">
                <div className="card">
                  <h3 className="dash-h">{tr("Quick actions", "ທາງລັດ")}</h3>
                  <div className="fin-quick">
                    <Link href="/inventory/receive"><NavIcon name="/inventory/receive" /><b>{tr("Receive goods", "ຮັບສິນຄ້າ")}</b><span>{tr("A delivery arrived", "ມີສິນຄ້າມາສົ່ງ")}</span></Link>
                    <Link href="/inventory/send"><NavIcon name="/inventory/send" /><b>{tr("Send goods", "ສົ່ງສິນຄ້າ")}</b><span>{tr("To another outlet", "ໄປຈຸດອື່ນ")}</span></Link>
                    <Link href="/inventory/count"><NavIcon name="/inventory/count" /><b>{tr("Stock count", "ນັບສະຕັອກ")}</b><span>{tr("Log today's count", "ບັນທຶກການນັບມື້ນີ້")}</span></Link>
                    <Link href="/inventory/expiry"><NavIcon name="/inventory/expiry" /><b>{tr("Report damage", "ລາຍງານເສຍຫາຍ")}</b><span>{tr("Broken or expired", "ແຕກ ຫຼື ໝົດອາຍຸ")}</span></Link>
                  </div>
                </div>
                <div className="card">
                  <h3 className="dash-h">{tr("Stock value by outlet", "ມູນຄ່າສະຕັອກຕາມຈຸດ")}</h3>
                  {d.data.by_outlet.length === 0 && <p className="empty">{tr("Nothing in stock yet — receive the first delivery.", "ຍັງບໍ່ມີສະຕັອກ — ຮັບສິນຄ້າເທື່ອທຳອິດ.")}</p>}
                  {[...d.data.by_outlet].sort((a, b) => b.value - a.value).map((x) => (
                    <div key={x.outlet} className="fin-bar-row">
                      <div><b>{x.outlet}</b><span className="mono">{lak(x.value)}</span></div>
                      <div className="fin-bar"><i style={{ width: `${(x.value / maxV) * 100}%` }} /></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </DataState>
    </div>
  );
}
