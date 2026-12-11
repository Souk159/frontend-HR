"use client";

import Link from "next/link";
import { DataState, Lede } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak } from "@/lib/format";
import { NavIcon } from "@/features/hr/NavIcon";
import { useWorkspaces, workspaceName } from "@/components/shell/WorkspaceShell";
import { useOverview, useWaiting } from "@/features/executive/api";
import { AlertList, WaitingCards } from "@/features/executive/ui";
import { KpiCard } from "@/features/finance/components";

/** v249 COO / CEO control centre: everything waiting for a signature, then a door to every workspace. */
export default function ExecHub() {
  const w = useWaiting();
  const o = useOverview("", "");
  const ws = useWorkspaces();
  const others = (ws.data?.workspaces ?? []).filter((x) => x.id !== "executive");
  return (
    <div className="subview dash">
      <Lede>{tr("Everything waiting for your signature across the group, and a way into every department.", "ທຸກຢ່າງທີ່ລໍຖ້າລາຍເຊັນເຈົ້າ ທົ່ວກຸ່ມ ແລະ ທາງເຂົ້າທຸກພະແນກ.")}</Lede>
      <DataState loading={w.isLoading} error={w.error}>{w.data && <WaitingCards w={w.data} top />}</DataState>
      {o.data && (
        <div className="kpi-row">
          <KpiCard dark label={tr("Revenue today", "ລາຍຮັບມື້ນີ້")} value={lak(o.data.revenue)} sub={tr(`${o.data.bills} bills · ${o.data.covers} covers`, `${o.data.bills} ບິນ · ${o.data.covers} ແຂກ`)} />
          <KpiCard tone={o.data.net_mtd < 0 ? "clay" : "moss"} label={tr("Net profit (month to date)", "ກຳໄລສຸດທິ (ເດືອນນີ້)")} value={lak(o.data.net_mtd)} sub={tr(`Revenue ${lak(o.data.rev_mtd)}`, `ລາຍຮັບ ${lak(o.data.rev_mtd)}`)} />
          <KpiCard tone="gold" label={tr("Occupancy tonight", "ອັດຕາເຂົ້າພັກຄືນນີ້")} value={`${o.data.occupancy.toFixed(0)}%`} sub={tr(`${o.data.in_house} in house`, `${o.data.in_house} ແຂກພັກຢູ່`)} />
          <KpiCard tone="clay" label={tr("Staff turnover (12 months)", "ອັດຕາລາອອກ (12 ເດືອນ)")} value={`${o.data.turnover_pct.toFixed(1)}%`} sub={tr(`${o.data.staff} staff · ${o.data.resigned_12m} left`, `${o.data.staff} ຄົນ · ອອກ ${o.data.resigned_12m}`)} />
        </div>
      )}
      <div className="dash-grid">
        <div className="card">
          <h3 className="dash-h">{tr("Needs attention", "ຕ້ອງໃສ່ໃຈ")}</h3>
          {o.data ? <AlertList alerts={o.data.alerts} /> : <DataState loading={o.isLoading} error={o.error}>{null}</DataState>}
        </div>
        <div className="card">
          <h3 className="dash-h">{tr("Departments", "ພະແນກ")}</h3>
          <ul className="attn-list">
            {others.map((x) => (
              <li key={x.id}>
                <span className="attn-icon info" aria-hidden><NavIcon name={x.href} /></span>
                <div className="attn-text"><b>Yorsys {workspaceName(x.id)}</b></div>
                <Link href={x.href} className="attn-btn">{tr("Open", "ເປີດ")} →</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
