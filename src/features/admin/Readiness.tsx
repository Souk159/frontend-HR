"use client";

import Link from "next/link";
import { DataState, Tag } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useReadiness, type OutletReadiness, type ReadyItem } from "./api";

const ICON = { ok: "✅", warn: "⚠️", bad: "⛔" } as const;

/** One outlet: progress, then each check with a link to the page that fixes it. */
function OutletRow({ o, open }: { o: OutletReadiness; open: boolean }) {
  const warn = o.items.filter((i) => i.level === "warn").length;
  const tag = !o.ready ? <Tag kind="low">{tr("Not ready", "ຍັງບໍ່ພ້ອມ")}</Tag> : warn ? <Tag kind="pending">{tr(`${warn} to check`, `ກວດ ${warn} ຂໍ້`)}</Tag> : <Tag kind="ok">{tr("Ready", "ພ້ອມຂາຍ")}</Tag>;
  return (
    <details className="ready-outlet" open={open}>
      <summary>
        <b>{o.outlet}</b>
        <span className="hint" style={{ margin: 0 }}>{o.property}</span>
        <span className="ready-bar" aria-hidden><i style={{ width: `${o.total ? (o.done / o.total) * 100 : 0}%` }} /></span>
        <span className="hint" style={{ margin: 0 }}>{o.done}/{o.total}</span>
        {tag}
      </summary>
      <ul className="ready-items">
        {o.items.map((i: ReadyItem) => (
          <li key={i.key} className={`ready-${i.level}`}>
            <span aria-hidden>{ICON[i.level]}</span>
            <div>
              <b>{tr(i.title, i.title_lo)}</b>
              {(i.detail || i.detail_lo) && <div className="hint" style={{ margin: 0 }}>{tr(i.detail, i.detail_lo)}</div>}
            </div>
            {i.link && i.level !== "ok" && <Link className="mini-btn" href={i.link}>{tr("Fix →", "ໄປຕັ້ງ →")}</Link>}
          </li>
        ))}
      </ul>
    </details>
  );
}

/**
 * "Is each outlet ready to sell?" — menu, tables, staff PINs, printers, tills.
 * onlyOpenIssues: the dashboards show just the outlets that still miss something.
 */
export function ReadinessCard({ onlyIssues }: { onlyIssues?: boolean }) {
  const r = useReadiness();
  const all = r.data ?? [];
  const list = onlyIssues ? all.filter((o) => !o.ready || o.items.some((i) => i.level !== "ok")) : all;
  if (onlyIssues && r.data && list.length === 0) return null;
  return (
    <div className="card admin-wide">
      <h3 className="dash-h">{tr("Ready to sell?", "ຈຸດຂາຍພ້ອມເປີດຂາຍບໍ່?")}</h3>
      <p className="hint" style={{ marginTop: -6 }}>
        {tr("What each outlet still needs before its tills can sell — press “Fix →” to go to the right page.", "ແຕ່ລະຈຸດຂາຍຍັງຂາດຫຍັງ ກ່ອນເຄື່ອງຂາຍຈະຂາຍໄດ້ — ກົດ “ໄປຕັ້ງ →” ເພື່ອໄປໜ້າທີ່ຕ້ອງຕັ້ງ.")}
      </p>
      <DataState loading={r.isLoading} error={r.error}>
        {list.length === 0 && <p className="empty">{tr("No outlet yet — add one below.", "ຍັງບໍ່ມີຈຸດຂາຍ — ເພີ່ມຢູ່ລຸ່ມນີ້.")}</p>}
        {list.map((o) => <OutletRow key={o.outlet_id} o={o} open={!o.ready || list.length === 1} />)}
      </DataState>
    </div>
  );
}
