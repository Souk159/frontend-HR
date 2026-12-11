"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, fmtMonth, lak, thisMonth, today } from "@/lib/format";
import { useCosts, usePL, useRevenue, type PL, type PLSection } from "@/features/finance/api";
import { FixIncomeStatement, KpiCard, PropertySelect, Tabs, downloadCSV, pct } from "@/features/finance/components";

type Tab = "is" | "fix";

/** v249 Income statement: one page with tabs — Income Statement · Fix Income Statement */
export default function IncomePage() {
  const [tab, setTab] = useState<Tab>("is");
  const [byRange, setByRange] = useState(false);
  const [month, setMonth] = useState(thisMonth());
  const [from, setFrom] = useState(`${thisMonth()}-01`);
  const [to, setTo] = useState(today());
  const [prop, setProp] = useState("");
  const [openAll, setOpenAll] = useState(0); // bump to open every header
  const params = byRange ? { from, to, property_id: prop || undefined } : { month, property_id: prop || undefined };
  const pl = usePL(params);

  const amounts = new Map<string, number>();
  for (const s of pl.data?.sections ?? []) for (const l of s.lines) amounts.set(l.id, l.amount);

  return (
    <div className="subview">
      <Lede>
        {tr(
          "The group's standard income statement. Click a header to see its lines. Every cost and revenue saved in Finance is added under its line; depreciation comes from the asset register.",
          "ງົບກຳໄລຂາດທຶນມາດຕະຖານຂອງກຸ່ມ. ກົດຫົວຂໍ້ເພື່ອເບິ່ງລາຍການ. ຕົ້ນທຶນ ແລະ ລາຍຮັບທີ່ບັນທຶກໃນບັນຊີ ຈະເຂົ້າໃນລາຍການຂອງມັນ; ຄ່າເສື່ອມມາຈາກທະບຽນຊັບສິນ.",
        )}
      </Lede>
      <Tabs<Tab> value={tab} onChange={setTab} items={[["is", tr("Income Statement", "ງົບກຳໄລຂາດທຶນ")], ["fix", tr("Fix Income Statement", "ແກ້ງົບກຳໄລຂາດທຶນ")]]} />
      {tab === "fix" ? (
        <FixIncomeStatement kinds={["rev", "cogs", "oh"]} amounts={byRange ? undefined : amounts} />
      ) : (
        <>
          <div className="land-row">
            <Field label={tr("Period", "ຊ່ວງເວລາ")} style={{ flex: "0 0 auto" }}>
              <div className="todo-tabs" style={{ margin: 0, flexWrap: "nowrap" }}>
                <button type="button" className={!byRange ? "active" : ""} onClick={() => setByRange(false)}>
                  {tr("Month", "ເດືອນ")}
                </button>
                <button type="button" className={byRange ? "active" : ""} onClick={() => setByRange(true)}>
                  {tr("Date range", "ຊ່ວງວັນທີ")}
                </button>
              </div>
            </Field>
            {byRange ? (
              <>
                <Field label={tr("From", "ຈາກວັນທີ")}>
                  <input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} />
                </Field>
                <Field label={tr("To", "ຫາວັນທີ")}>
                  <input type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} />
                </Field>
              </>
            ) : (
              <Field label={tr("Month", "ເດືອນ")}>
                <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
              </Field>
            )}
            <Field label={tr("Property", "ຣີສອດ")}>
              <PropertySelect value={prop} onChange={setProp} />
            </Field>
            <div className="fin-actions">
              <button type="button" className="mini-btn" onClick={() => setOpenAll((n) => n + 1)}>
                {tr("Expand all", "ເປີດທັງໝົດ")}
              </button>
              <button type="button" className="mini-btn" disabled={!pl.data} onClick={() => pl.data && exportPL(pl.data)}>
                {tr("Export to Excel", "ສົ່ງອອກ Excel")}
              </button>
            </div>
          </div>
          <DataState loading={pl.isLoading} error={pl.error}>
            {pl.data && <Statement pl={pl.data} label={byRange ? `${fmtDate(from)} → ${fmtDate(to)}` : fmtMonth(month)} openAll={openAll} />}
          </DataState>
          <DayActivity prop={prop} />
        </>
      )}
    </div>
  );
}

function Statement({ pl, label, openAll }: { pl: PL; label: string; openAll: number }) {
  const t = pl.totals;
  const rev = pl.sections.filter((s) => s.kind === "rev");
  const cogs = pl.sections.filter((s) => s.kind === "cogs");
  const oh = pl.sections.filter((s) => s.kind === "oh");
  const byId = new Map(pl.sections.map((s) => [s.id, s]));
  // a COGS header is compared with its related revenue header
  const base = (s: PLSection) => (s.kind === "cogs" ? (s.related_rev ? byId.get(s.related_rev)?.total ?? 0 : t.rev) : t.rev);
  const total = (label: string, v: number, dark = false) => (
    <div className={`pl-total${dark ? " dark" : ""}`}>
      <span>{label}</span>
      <span className="mono">{lak(v)}</span>
      <span className="pl-pct">{pct(v, t.rev)}</span>
    </div>
  );
  const plain = (label: string, v: number) => (
    <div className="pl-line plain">
      <span>{label}</span>
      <span className="mono">{lak(v)}</span>
      <span className="pl-pct">{pct(v, t.rev)}</span>
    </div>
  );
  const sec = (s: PLSection) => (
    <details className="pl-sec" key={`${s.id}-${openAll}`} open={openAll > 0}>
      <summary>
        <span>{s.title}</span>
        <span className="mono">{lak(s.total)}</span>
        <span className="pl-pct">{pct(s.total, base(s))}</span>
      </summary>
      <div className="pl-line head">
        <span>{tr("Line", "ລາຍການ")}</span>
        <span>{tr("Amount", "ຈຳນວນເງິນ")}</span>
        <span>{s.kind === "rev" ? tr("% of header", "% ຂອງຫົວຂໍ້") : s.kind === "cogs" ? tr("% of related revenue", "% ຂອງລາຍຮັບທີ່ກ່ຽວຂ້ອງ") : tr("% of revenue", "% ຂອງລາຍຮັບ")}</span>
      </div>
      {s.lines.map((l) => (
        <div className={`pl-line${l.amount ? "" : " zero"}`} key={l.id}>
          <span>{l.name}</span>
          <span className="mono">{lak(l.amount)}</span>
          <span className="pl-pct">{pct(l.amount, s.kind === "rev" ? s.total : base(s))}</span>
        </div>
      ))}
    </details>
  );
  const unfiled = (k: string, label: string) => (pl.unfiled[k] ? plain(label, pl.unfiled[k]) : null);

  return (
    <>
      {pl.closed && <p className="pay-period">{tr("🔒 This month is closed — locked for good.", "🔒 ເດືອນນີ້ປິດແລ້ວ — ລັອກຖາວອນ.")}</p>}
      <div className="kpi-row">
        <KpiCard dark label={tr("Revenue", "ລາຍຮັບ")} value={lak(t.rev)} sub={label} />
        <KpiCard tone="moss" label={tr("Gross operating profit", "ກຳໄລຂັ້ນຕົ້ນ")} value={lak(t.gop)} sub={pct(t.gop, t.rev)} />
        <KpiCard tone="gold" label="EBITDA" value={lak(t.ebitda)} sub={pct(t.ebitda, t.rev)} />
        <KpiCard label={tr("Net income", "ກຳໄລສຸດທິ")} value={lak(t.net)} sub={pct(t.net, t.rev)} />
      </div>
      <div className="card pl-card">
        <div className="pl-line head">
          <span>{label}</span>
          <span>{tr("Amount", "ຈຳນວນເງິນ")}</span>
          <span>{tr("% rev.", "% ລາຍຮັບ")}</span>
        </div>
        <h3 className="fin-section-t">{tr("Revenue", "ລາຍຮັບ")}</h3>
        {rev.map(sec)}
        {unfiled("rev", tr("Revenue not under a line (older entries)", "ລາຍຮັບທີ່ບໍ່ມີລາຍການ (ບັນທຶກເກົ່າ)"))}
        {total(tr("Total revenue", "ລາຍຮັບທັງໝົດ"), t.rev)}
        <h3 className="fin-section-t">{tr("Cost of goods sold", "ຕົ້ນທຶນຂາຍ")}</h3>
        {cogs.map(sec)}
        {unfiled("cogs", tr("Cost not under a line (older entries)", "ຕົ້ນທຶນທີ່ບໍ່ມີລາຍການ (ບັນທຶກເກົ່າ)"))}
        {total(tr("Total cost of goods sold", "ຕົ້ນທຶນຂາຍທັງໝົດ"), t.cogs)}
        {total(tr("Gross operating profit", "ກຳໄລຂັ້ນຕົ້ນ"), t.gop, true)}
        <h3 className="fin-section-t">{tr("Overheads", "ຄ່າໃຊ້ຈ່າຍບໍລິຫານ")}</h3>
        {oh.map(sec)}
        {unfiled("overhead", tr("Overhead not under a line (older entries)", "ຄ່າບໍລິຫານທີ່ບໍ່ມີລາຍການ (ບັນທຶກເກົ່າ)"))}
        {total("EBITDA", t.ebitda, true)}
        {plain(tr("Depreciation (monthly, from the asset register)", "ຄ່າເສື່ອມ (ລາຍເດືອນ ຈາກທະບຽນຊັບສິນ)"), t.dep)}
        {plain(tr("Taxes", "ອາກອນ"), t.tax)}
        {total("EBIT", t.ebit)}
        {plain(tr("Interest", "ດອກເບ້ຍ"), t.interest)}
        {total(tr("Net income", "ກຳໄລສຸດທິ"), t.net, true)}
      </div>
    </>
  );
}

function exportPL(pl: PL) {
  const t = pl.totals;
  const rows: (string | number)[][] = [[tr("Income statement", "ງົບກຳໄລຂາດທຶນ"), `${pl.from} → ${pl.to}`], [], [tr("Header", "ຫົວຂໍ້"), tr("Line", "ລາຍການ"), tr("Amount", "ຈຳນວນເງິນ")]];
  for (const s of pl.sections) for (const l of s.lines) rows.push([s.title, l.name, l.amount]);
  rows.push(
    [],
    ["", tr("Total revenue", "ລາຍຮັບທັງໝົດ"), t.rev],
    ["", tr("Total cost of goods sold", "ຕົ້ນທຶນຂາຍທັງໝົດ"), t.cogs],
    ["", tr("Gross operating profit", "ກຳໄລຂັ້ນຕົ້ນ"), t.gop],
    ["", tr("Overheads", "ຄ່າໃຊ້ຈ່າຍບໍລິຫານ"), t.oh],
    ["", "EBITDA", t.ebitda],
    ["", tr("Depreciation", "ຄ່າເສື່ອມ"), t.dep],
    ["", tr("Taxes", "ອາກອນ"), t.tax],
    ["", "EBIT", t.ebit],
    ["", tr("Interest", "ດອກເບ້ຍ"), t.interest],
    ["", tr("Net income", "ກຳໄລສຸດທິ"), t.net],
  );
  downloadCSV(`income-statement-${pl.from}_${pl.to}.csv`, rows);
}

/** "View live activity for a specific date" */
function DayActivity({ prop }: { prop: string }) {
  const [date, setDate] = useState(today());
  const costs = useCosts({ from: date, to: date, property_id: prop || undefined });
  const rev = useRevenue({ from: date, to: date, property_id: prop || undefined });
  const c = costs.data ?? [];
  const r = rev.data ?? [];
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="fin-card-h">
        <h3>{tr("Activity on a specific date", "ການເຄື່ອນໄຫວຂອງວັນໃດໜຶ່ງ")}</h3>
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
      </div>
      <div className="kpi-row">
        <KpiCard tone="clay" label={tr("Cost entry", "ບັນທຶກຕົ້ນທຶນ")} value={lak(c.reduce((s, x) => s + x.amount, 0))} sub={tr(`${c.length} line(s)`, `${c.length} ລາຍການ`)} />
        <KpiCard tone="moss" label={tr("Revenue entry", "ບັນທຶກລາຍຮັບ")} value={lak(r.reduce((s, x) => s + x.amount, 0))} sub={tr(`${r.length} entr${r.length === 1 ? "y" : "ies"}`, `${r.length} ລາຍການ`)} />
      </div>
      <Table head={[tr("Source", "ທີ່ມາ"), tr("What", "ລາຍການ"), tr("Amount", "ຈຳນວນເງິນ")]}>
        {c.length + r.length === 0 && <EmptyRow cols={3}>{tr("Nothing recorded on this date.", "ບໍ່ມີການບັນທຶກໃນວັນນີ້.")}</EmptyRow>}
        {c.map((x) => (
          <tr key={x.id}>
            <td>
              <span className="tag-low">{tr("Cost", "ຕົ້ນທຶນ")}</span>
            </td>
            <td>
              {x.line} — {x.supplier}
            </td>
            <td className="mono">{lak(x.amount)}</td>
          </tr>
        ))}
        {r.map((x) => (
          <tr key={x.id}>
            <td>
              <span className="tag-ok">{tr("Revenue", "ລາຍຮັບ")}</span>
            </td>
            <td>
              {x.line}
              {x.description ? ` — ${x.description}` : ""}
            </td>
            <td className="mono">{lak(x.amount)}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
