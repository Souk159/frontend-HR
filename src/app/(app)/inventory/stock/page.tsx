"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak } from "@/lib/format";
import { useCorrectStock, useSaveMin, useStock, type StockRow } from "@/features/inventory/api";
import { OutletSelect, StoreBanner, qty } from "@/features/inventory/components";
import { useWorkspaces } from "@/components/shell/WorkspaceShell";
import { KpiCard, downloadCSV } from "@/features/finance/components";

/** v249 Stock levels: what we have, where. Red rows are below their minimum. */
export default function StockPage() {
  const [outlet, setOutlet] = useState("");
  const [low, setLow] = useState(false);
  const [q, setQ] = useState("");
  const s = useStock(outlet || undefined);
  // a role Admin gave some outlets' stock may look, not correct
  const stockOnly = !!useWorkspaces().data?.workspaces.find((w) => w.id === "inventory")?.stock_only;
  const [editing, setEditing] = useState<StockRow | null>(null);
  const rows = (s.data ?? [])
    .filter((r) => (!low || r.low) && (!q.trim() || r.name.toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => Number(b.low) - Number(a.low) || a.name.localeCompare(b.name));
  return (
    <div className="subview">
      {!stockOnly && <StoreBanner />}
      <Lede>{tr("What we have, where. Rows in red are below their minimum level. Every correction goes into the audit log.", "ມີຫຍັງ ຢູ່ໃສ. ແຖວສີແດງ = ຕ່ຳກວ່າຂັ້ນຕ່ຳ. ທຸກການແກ້ໄຂ ລົງບັນທຶກກວດສອບ.")}</Lede>
      <div className="land-row">
        <Field label={tr("Outlet", "ຈຸດ")}><OutletSelect value={outlet} onChange={setOutlet} all={tr("All outlets", "ທຸກຈຸດ")} /></Field>
        <Field label={tr("Search", "ຊອກຫາ")} grow={2}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Item name…", "ຊື່ສິນຄ້າ…")} /></Field>
        <label className="fin-check" style={{ alignSelf: "center" }}><input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} /> {tr("Low only", "ສະເພາະໃກ້ໝົດ")}</label>
        <div className="fin-actions">
          <button type="button" className="mini-btn" disabled={!rows.length} onClick={() => downloadCSV("stock-levels.csv", [
            [tr("Item", "ສິນຄ້າ"), tr("Outlet", "ຈຸດ"), tr("On hand", "ມີ"), tr("Unit", "ຫົວໜ່ວຍ"), tr("Minimum", "ຂັ້ນຕ່ຳ"), tr("Unit cost", "ຕົ້ນທຶນ/ໜ່ວຍ"), tr("Value", "ມູນຄ່າ")],
            ...rows.map((r) => [r.name, r.outlet, r.qty, r.unit, r.min, r.unit_cost, Math.round(r.value)]),
          ])}>{tr("Export to Excel", "ສົ່ງອອກ Excel")}</button>
        </div>
      </div>
      <div className="kpi-row" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <KpiCard label={tr("Items shown", "ລາຍການ")} value={rows.length} />
        <KpiCard tone="moss" label={tr("Value shown", "ມູນຄ່າ")} value={lak(rows.reduce((a, r) => a + r.value, 0))} />
        <KpiCard tone="clay" label={tr("Low", "ໃກ້ໝົດ")} value={rows.filter((r) => r.low).length} sub={tr("Below minimum", "ຕ່ຳກວ່າຂັ້ນຕ່ຳ")} />
      </div>
      <DataState loading={s.isLoading} error={s.error}>
        <Table head={[tr("Item", "ສິນຄ້າ"), tr("Outlet", "ຈຸດ"), tr("On hand", "ມີ"), tr("Minimum", "ຂັ້ນຕ່ຳ"), tr("Unit cost", "ຕົ້ນທຶນ/ໜ່ວຍ"), tr("Value", "ມູນຄ່າ"), ""]}>
          {rows.length === 0 && <EmptyRow cols={7}>{tr("Nothing in stock here yet.", "ຍັງບໍ່ມີສະຕັອກ.")}</EmptyRow>}
          {rows.map((r) => (
            <tr key={r.item_id + r.outlet_id} className={r.low ? "inv-row-low" : ""}>
              <td><b>{r.name}</b>{r.kind === "raw" && <div className="hint">{tr("Kitchen ingredient", "ວັດຖຸດິບຄົວ")}</div>}</td>
              <td>{r.outlet}<div className="hint">{r.property}</div></td>
              <td className="mono">{qty(r.qty)} {r.unit}</td>
              <td className="mono">{r.min ? qty(r.min) : "—"}{r.own_min && <div className="hint">{tr("this outlet", "ສະເພາະຈຸດນີ້")}</div>}</td>
              <td className="mono">{lak(r.unit_cost)}</td>
              <td className="mono">{lak(r.value)}</td>
              <td style={{ textAlign: "right" }}>{!stockOnly && <button type="button" className="mini-btn" onClick={() => setEditing(r)}>{tr("Correct / minimum", "ແກ້ / ຂັ້ນຕ່ຳ")}</button>}</td>
            </tr>
          ))}
        </Table>
      </DataState>
      <Modal wide open={!!editing} onClose={() => setEditing(null)} title={editing ? `${editing.name} — ${editing.outlet}` : ""}>
        {editing && <Correct key={editing.item_id + editing.outlet_id} r={editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

function Correct({ r, onDone }: { r: StockRow; onDone: () => void }) {
  const dlg = useDialogs();
  const correct = useCorrectStock();
  const saveMin = useSaveMin();
  const [real, setReal] = useState(String(r.qty));
  const [reason, setReason] = useState("");
  const [min, setMin] = useState(r.own_min ? String(r.min) : "");
  async function run(fn: () => Promise<unknown>, title: string) {
    try {
      await fn();
      onDone();
      dlg.success(title, `${r.name} — ${r.outlet}`);
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <h3 className="fin-section-t" style={{ marginTop: 0 }}>{tr("Correct the quantity on hand", "ແກ້ຈຳນວນທີ່ມີຢູ່ແທ້")}</h3>
      <p className="hint" style={{ marginTop: 0 }}>{tr(`The system says ${qty(r.qty)} ${r.unit}. Every correction is kept in the audit log.`, `ລະບົບບອກ ${qty(r.qty)} ${r.unit}. ທຸກການແກ້ໄຂ ລົງບັນທຶກກວດສອບ.`)}</p>
      <div className="land-row">
        <Field label={tr("Real quantity on hand", "ຈຳນວນແທ້")}><input type="number" min={0} value={real} onChange={(e) => setReal(e.target.value)} /></Field>
        <Field label={tr("Reason", "ເຫດຜົນ")} grow={2}><input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={tr("e.g. Found 2 bags in the back room", "ເຊັ່ນ ພົບອີກ 2 ຖົງຢູ່ຫ້ອງຫຼັງ")} /></Field>
      </div>
      <div className="modal-actions">
        <button type="button" className="submit-btn" disabled={!reason.trim() || correct.isPending || Number(real) < 0} onClick={() => run(() => correct.mutateAsync({ item_id: r.item_id, outlet_id: r.outlet_id, qty: Number(real), reason }), tr("Stock corrected", "ແກ້ສະຕັອກແລ້ວ"))}>
          {tr("Save correction", "ບັນທຶກການແກ້ໄຂ")}
        </button>
      </div>
      <h3 className="fin-section-t">{tr("Minimum at this outlet", "ຂັ້ນຕ່ຳ ຢູ່ຈຸດນີ້")}</h3>
      <div className="land-row" style={{ alignItems: "flex-end" }}>
        <Field label={tr("Minimum (blank = the item's default)", "ຂັ້ນຕ່ຳ (ວ່າງ = ຕາມຄ່າເລີ່ມຕົ້ນຂອງສິນຄ້າ)")}><input type="number" min={0} value={min} onChange={(e) => setMin(e.target.value)} /></Field>
        <button type="button" className="mini-btn" style={{ marginBottom: 12 }} disabled={saveMin.isPending} onClick={() => run(() => saveMin.mutateAsync({ item_id: r.item_id, outlet_id: r.outlet_id, min: min === "" ? null : Number(min) }), tr("Minimum saved", "ບັນທຶກຂັ້ນຕ່ຳແລ້ວ"))}>
          {tr("Save minimum", "ບັນທຶກຂັ້ນຕ່ຳ")}
        </button>
      </div>
    </div>
  );
}
