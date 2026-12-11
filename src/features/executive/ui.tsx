"use client";

import Link from "next/link";
import { tr } from "@/lib/i18n";
import { NavIcon } from "@/features/hr/NavIcon";
import { useInvProperties } from "@/features/inventory/api";
import type { ExecAlert, Waiting } from "./api";

/** Backend alerts come in English; give them their Lao wording. */
export function alertText(a: ExecAlert): string {
  const t = a.text;
  const rules: [RegExp, (m: RegExpMatchArray) => string][] = [
    [/^(.*) below minimum$/, (m) => `${m[1]} ຕ່ຳກວ່າຂັ້ນຕ່ຳ`],
    [/^(\d+) bill correction\(s\) pending review$/, (m) => `${m[1]} ຄຳຂໍແກ້ບິນ ລໍຖ້າກວດ`],
    [/^(\d+) document\(s\) waiting for your signature$/, (m) => `${m[1]} ເອກະສານ ລໍຖ້າລາຍເຊັນເຈົ້າ`],
    [/^HR sent a reminder about (\d+) request\(s\)$/, (m) => `HR ສົ່ງການເຕືອນ ${m[1]} ຄຳຂໍ`],
    [/^(\d+) HR request\(s\) waiting for you$/, (m) => `${m[1]} ຄຳຂໍ HR ລໍຖ້າເຈົ້າ`],
    [/^(\d+) request\(s\) from other departments$/, (m) => `${m[1]} ຄຳຂໍຈາກພະແນກອື່ນ`],
    [/^(\d+) month\(s\) waiting for you to close$/, (m) => `${m[1]} ເດືອນ ລໍຖ້າເຈົ້າປິດ`],
    [/^(\d+) complimentary bill\(s\) today$/, (m) => `${m[1]} ບິນຟຣີ ມື້ນີ້`],
    [/^₭ (.*) owed to suppliers$/, (m) => `ຄ້າງຈ່າຍຜູ້ສະໜອງ ₭ ${m[1]}`],
  ];
  for (const [re, lo] of rules) {
    const m = t.match(re);
    if (m) return tr(t, lo(m));
  }
  return t;
}

export function AlertList({ alerts }: { alerts: ExecAlert[] }) {
  if (!alerts.length) return <p className="empty">{tr("Nothing needs attention — all caught up.", "ບໍ່ມີຫຍັງຄ້າງ.")}</p>;
  return (
    <ul className="attn-list">
      {alerts.map((a, i) => (
        <li key={i}>
          <span className={`attn-icon ${a.tone}`} aria-hidden><NavIcon name={a.icon} /></span>
          <div className="attn-text"><b>{alertText(a)}</b></div>
          {a.href && <Link href={a.href} className="attn-btn">{tr("Open", "ເປີດ")} →</Link>}
        </li>
      ))}
    </ul>
  );
}

/** The four kinds of sign-off as cards (the hub and the GM dashboard). */
export function WaitingCards({ w, top }: { w: Waiting; top: boolean }) {
  const cards: [string, number, string, string][] = [
    ["/executive/sign", w.plans, tr("Procurement plans", "ແຜນຈັດຊື້"), tr("to sign", "ລໍຖ້າເຊັນ")],
    ["/executive/hr-approvals", w.hr, tr("HR requests", "ຄຳຂໍ HR"), tr("to approve", "ລໍຖ້າອະນຸມັດ")],
    ["/executive/other", w.other, tr("Other departments", "ພະແນກອື່ນ"), tr("menu, tables, recipes…", "ເມນູ, ໂຕະ, ສູດ…")],
    ...(top ? [["/executive/close", w.periods, tr("Month close", "ປິດເດືອນ"), tr("to sign", "ລໍຖ້າເຊັນ")] as [string, number, string, string]] : []),
    ["/executive/bill-requests", w.bill_reqs, tr("Bill corrections", "ຄຳຂໍແກ້ບິນ"), tr("pending at the tills", "ຄ້າງຢູ່ເຄື່ອງຂາຍ")],
  ];
  return (
    <div className="exec-wait">
      {cards.map(([href, n, label, sub]) => (
        <Link key={href} href={href} className={`card exec-wait-card${n ? " hot" : ""}`}>
          <span className="exec-wait-ic" aria-hidden><NavIcon name={href} /></span>
          <b className="mono">{n}</b>
          <span>{label}</span>
          <small>{sub}</small>
        </Link>
      ))}
    </div>
  );
}

export function PropSelect({ value, onChange, allLabel }: { value: string; onChange: (v: string) => void; allLabel?: string }) {
  const p = useInvProperties();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{allLabel ?? tr("All properties (group)", "ທຸກຣີສອດ (ທັງກຸ່ມ)")}</option>
      {(p.data ?? []).map((x) => (
        <option key={x.id} value={x.id}>{x.name}</option>
      ))}
    </select>
  );
}

export const delta = (now: number, before: number) => {
  if (!before) return "";
  const d = ((now - before) / before) * 100;
  return `${d >= 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(0)}% ${tr("vs last week", "ທຽບອາທິດກ່ອນ")}`;
};

/** A plain bar chart in our card style (no chart library). */
export function Bars({ rows, fmt }: { rows: { label: string; value: number; sub?: string }[]; fmt: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="exec-bars">
      {rows.map((r) => (
        <div key={r.label} className="exec-bar" title={`${r.label}: ${fmt(r.value)}`}>
          <i style={{ height: `${(r.value / max) * 100}%` }} />
          <span>{r.label}</span>
        </div>
      ))}
    </div>
  );
}
