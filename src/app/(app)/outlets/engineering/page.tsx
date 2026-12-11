"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table, Tag, type TagKind } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak, today } from "@/lib/format";
import { KpiCard, Tabs, downloadCSV } from "@/features/finance/components";
import { useMenuEng, type EngRow } from "@/features/outlets/api";
import { OutletFilter } from "@/features/outlets/fnb";

type By = "day" | "month" | "year";
type Cls = EngRow["class"];
const CLASS: Record<Cls, { tag: TagKind; tone?: "moss" | "gold" | "clay"; en: string; lo: string; hintEn: string; hintLo: string }> = {
  Star: { tag: "ok", tone: "moss", en: "Stars", lo: "ດາວ (Star)", hintEn: "High sales, high margin — protect", hintLo: "ຂາຍດີ ກຳໄລສູງ — ຮັກສາໄວ້" },
  Puzzle: { tag: "pending", en: "Puzzles", lo: "ປິດສະໜາ (Puzzle)", hintEn: "Low sales, high margin — promote", hintLo: "ຂາຍໜ້ອຍ ກຳໄລສູງ — ໂປຣໂມດ" },
  "Plow-horse": { tag: "pending", tone: "gold", en: "Plow-horses", lo: "ມ້າໄຖ (Plow-horse)", hintEn: "High sales, low margin — re-cost", hintLo: "ຂາຍດີ ກຳໄລຕ່ຳ — ຄິດຕົ້ນທຶນໃໝ່" },
  Dog: { tag: "low", tone: "clay", en: "Dogs", lo: "ໝາ (Dog)", hintEn: "Low sales, low margin — rework or remove", hintLo: "ຂາຍໜ້ອຍ ກຳໄລຕ່ຳ — ປັບ ຫຼື ເອົາອອກ" },
};
const clsName = (c: Cls) => tr(c, CLASS[c].lo);
type Flag = "" | "remove" | "reprice";
const flagLabel = (f: Flag) => (f === "remove" ? tr("Should be removed", "ຄວນເອົາອອກ") : f === "reprice" ? tr("Should be repriced", "ຄວນປັບລາຄາ") : tr("OK", "ປົກກະຕິ"));

const pad = (n: number) => String(n).padStart(2, "0");
function range(by: By, from: string, to: string, month: string, year: string): [string, string] {
  if (by === "day") return [from, to];
  if (by === "year") return [`${year}-01-01`, `${year}-12-31`];
  const [y, m] = month.split("-").map(Number);
  return [`${month}-01`, `${month}-${pad(new Date(y, m, 0).getDate())}`];
}

/** v249 Menu engineering: sales volume against margin for every dish — Stars, Puzzles, Plow-horses, Dogs. */
export default function EngineeringPage() {
  const t = today();
  const [by, setBy] = useState<By>("month");
  const [from, setFrom] = useState(`${t.slice(0, 8)}01`);
  const [to, setTo] = useState(t);
  const [month, setMonth] = useState(t.slice(0, 7));
  const [year, setYear] = useState(t.slice(0, 4));
  const [outlet, setOutlet] = useState("");
  const [cat, setCat] = useState("");
  const [show, setShow] = useState("");
  const [std, setStd] = useState(30);
  const [f, tt] = range(by, from, to, month, year);
  const eng = useMenuEng(f, tt, outlet);
  const all = (eng.data?.rows ?? []).map((r) => {
    const over = r.food_cost_pct > std;
    const flag: Flag = r.class === "Dog" ? "remove" : r.class === "Plow-horse" || over ? "reprice" : "";
    return { ...r, over, flag };
  });
  const cats = [...new Set(all.map((r) => r.category))];
  const rows = all.filter((r) => (!cat || r.category === cat) && (!show || (show === "overfc" ? r.over : r.class === show)));
  const years = Array.from({ length: 4 }, (_, i) => String(Number(t.slice(0, 4)) - i));
  function exportRows() {
    downloadCSV(`menu-engineering-${f}-${tt}.csv`, [
      ["Menu item", "Category", "Units sold", "Revenue", "Food cost %", "Contribution margin", "Classification", "Flag"],
      ...rows.map((r) => [r.name, r.category, r.units, r.revenue, r.food_cost_pct.toFixed(1), r.margin, r.class, flagLabel(r.flag)]),
    ]);
  }
  return (
    <div className="subview">
      <Lede>{tr("Sales volume against margin for every dish — the classic menu-engineering matrix. Stars: protect. Puzzles: promote. Plow-horses: re-cost. Dogs: rework or remove.", "ປະລິມານຂາຍ ທຽບກັບກຳໄລ ຂອງທຸກເມນູ. ດາວ: ຮັກສາ. ປິດສະໜາ: ໂປຣໂມດ. ມ້າໄຖ: ຄິດຕົ້ນທຶນໃໝ່. ໝາ: ປັບ ຫຼື ເອົາອອກ.")}</Lede>
      <Tabs<By> value={by} onChange={setBy} items={[["day", tr("By day", "ຕາມວັນ")], ["month", tr("By month", "ຕາມເດືອນ")], ["year", tr("By year", "ຕາມປີ")]]} />
      <div className="land-row">
        {by === "day" && (
          <>
            <Field label={tr("From date", "ຈາກວັນທີ")}><input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} /></Field>
            <Field label={tr("To date", "ຫາວັນທີ")}><input type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} /></Field>
          </>
        )}
        {by === "month" && <Field label={tr("Month", "ເດືອນ")}><input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></Field>}
        {by === "year" && (
          <Field label={tr("Year", "ປີ")}>
            <select value={year} onChange={(e) => setYear(e.target.value)}>{years.map((y) => <option key={y}>{y}</option>)}</select>
          </Field>
        )}
        <Field label={tr("Outlet", "ຈຸດຂາຍ")}><OutletFilter value={outlet} onChange={setOutlet} allLabel={tr("All outlets", "ທຸກຈຸດ")} /></Field>
        <button type="button" className="mini-btn" style={{ alignSelf: "flex-end", marginBottom: 6 }} disabled={rows.length === 0} onClick={exportRows}>⬇ {tr("Export", "ສົ່ງອອກ")}</button>
      </div>
      <div className="eng-legend">
        {(Object.keys(CLASS) as Cls[]).map((c) => (
          <button key={c} type="button" className="kpi-link" style={{ border: 0, background: "none", padding: 0, textAlign: "left", cursor: "pointer" }} onClick={() => setShow(show === c ? "" : c)}>
            <KpiCard tone={CLASS[c].tone} label={tr(CLASS[c].en, CLASS[c].lo)} value={all.filter((r) => r.class === c).length} sub={tr(CLASS[c].hintEn, CLASS[c].hintLo)} />
          </button>
        ))}
      </div>
      <div className="land-row">
        <Field label={tr("Category", "ໝວດ")}>
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">{tr("All categories", "ທຸກໝວດ")}</option>
            {cats.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label={tr("Show", "ສະແດງ")}>
          <select value={show} onChange={(e) => setShow(e.target.value)}>
            <option value="">{tr("All dishes", "ທຸກເມນູ")}</option>
            <option value="Star">⭐ {tr("Best sellers (Star)", "ຂາຍດີທີ່ສຸດ (Star)")}</option>
            <option value="Puzzle">🧩 {tr("Hidden gems (Puzzle)", "ເພັດທີ່ເຊື່ອງ (Puzzle)")}</option>
            <option value="Plow-horse">🐴 {tr("Needs re-costing (Plow-horse)", "ຕ້ອງຄິດຕົ້ນທຶນໃໝ່ (Plow-horse)")}</option>
            <option value="Dog">🐶 {tr("Should be removed (Dog)", "ຄວນເອົາອອກ (Dog)")}</option>
            <option value="overfc">🔺 {tr("Over standard food cost %", "ເກີນ % ຕົ້ນທຶນມາດຕະຖານ")}</option>
          </select>
        </Field>
        <Field label={tr("Standard food cost %", "% ຕົ້ນທຶນມາດຕະຖານ")}>
          <input type="number" min={0} max={100} value={std} onChange={(e) => setStd(Number(e.target.value) || 0)} style={{ width: 90, textAlign: "right" }} />
        </Field>
        {(cat || show) && <button type="button" className="mini-btn" style={{ alignSelf: "flex-end", marginBottom: 6 }} onClick={() => { setCat(""); setShow(""); }}>✕ {tr("Clear", "ລ້າງ")}</button>}
      </div>
      <DataState loading={eng.isLoading} error={eng.error}>
        <Table head={[tr("Menu item", "ເມນູ"), tr("Category", "ໝວດ"), tr("Units sold", "ຈຳນວນຂາຍ"), tr("Revenue", "ລາຍຮັບ"), tr("Food cost %", "% ຕົ້ນທຶນອາຫານ"), tr("Contribution margin", "ກຳໄລຕໍ່ຈານ"), tr("Classification", "ການຈັດກຸ່ມ"), tr("Flag", "ໝາຍເຫດ")]}>
          {rows.length === 0 && <EmptyRow cols={8}>{tr("No dishes match these filters.", "ບໍ່ມີເມນູທີ່ກົງກັບຕົວກັ່ນຕອງ.")}</EmptyRow>}
          {rows.map((r) => (
            <tr key={r.id}>
              <td><b>{r.name}</b></td>
              <td>{r.category}</td>
              <td className="mono">{r.units}</td>
              <td className="mono">{lak(r.revenue)}</td>
              <td className="mono"><b className={r.over ? "c-clay" : ""}>{r.food_cost_pct.toFixed(1)}%</b></td>
              <td className="mono">{lak(r.margin)}</td>
              <td><Tag kind={CLASS[r.class].tag}>{clsName(r.class)}</Tag></td>
              <td><Tag kind={r.flag === "remove" ? "low" : r.flag === "reprice" ? "pending" : "ok"}>{flagLabel(r.flag)}</Tag></td>
            </tr>
          ))}
        </Table>
      </DataState>
      <p className="hint" style={{ marginTop: 10 }}>{tr(`Units sold come from paid bills at the tills. Food cost % uses each ingredient's latest Inventory receiving price. Red food cost % is over your standard of ${std}%. Export sends the dishes shown above to Excel (CSV).`, `ຈຳນວນຂາຍມາຈາກບິນທີ່ຈ່າຍແລ້ວ. % ຕົ້ນທຶນໃຊ້ລາຄາຮັບເຂົ້າສາງຫຼ້າສຸດ. ສີແດງ = ເກີນມາດຕະຖານ ${std}%. ສົ່ງອອກ ຈະສົ່ງເມນູທີ່ສະແດງຢູ່ເປັນ Excel (CSV).`)}</p>
    </div>
  );
}
