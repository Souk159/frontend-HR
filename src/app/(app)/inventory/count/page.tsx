"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate } from "@/lib/format";
import { useCountSheet, useSaveCounts } from "@/features/inventory/api";
import { OutletSelect, qty } from "@/features/inventory/components";

/** v249 Stock count: type in what each department counted on the floor. Mismatches show up in Stock imbalance. */
export default function CountPage() {
  const [outlet, setOutlet] = useState("");
  const [blind, setBlind] = useState(false);
  const sheet = useCountSheet(outlet);
  const save = useSaveCounts();
  const dlg = useDialogs();
  const [typed, setTyped] = useState<Record<string, string>>({});
  async function submit() {
    const counts = Object.entries(typed).filter(([, v]) => v !== "").map(([item_id, v]) => ({ item_id, qty: Number(v) }));
    if (!counts.length) return;
    try {
      const res = await save.mutateAsync({ outlet_id: outlet, counts });
      setTyped({});
      dlg.success(tr("Count saved", "ບັນທຶກການນັບແລ້ວ"), tr(`${res.saved} item(s). Anything that doesn't match is on Stock imbalance.`, `${res.saved} ລາຍການ. ອັນທີ່ບໍ່ກົງ ຢູ່ໜ້າ ສະຕັອກບໍ່ກົງກັນ.`));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="subview">
      <Lede>{tr("Type in what was counted on the floor today. Anything that doesn't match the system shows up in Stock imbalance — nothing changes the stock until it is balanced there.", "ພິມຈຳນວນທີ່ນັບໄດ້ມື້ນີ້. ອັນທີ່ບໍ່ກົງກັບລະບົບ ຈະຢູ່ໜ້າ ສະຕັອກບໍ່ກົງກັນ — ສະຕັອກບໍ່ປ່ຽນ ຈົນກວ່າຈະປັບຢູ່ໜ້ານັ້ນ.")}</Lede>
      <div className="land-row">
        <Field label={tr("Outlet", "ຈຸດ")} grow={2}><OutletSelect value={outlet} onChange={(v) => { setOutlet(v); setTyped({}); }} /></Field>
        <label className="fin-check" style={{ alignSelf: "center" }}><input type="checkbox" checked={blind} onChange={(e) => setBlind(e.target.checked)} /> {tr("Blind count (hide what the system says)", "ນັບແບບບໍ່ເຫັນຍອດລະບົບ")}</label>
      </div>
      {outlet && (
        <DataState loading={sheet.isLoading} error={sheet.error}>
          <Table head={[tr("Item", "ສິນຄ້າ"), ...(blind ? [] : [tr("System says", "ລະບົບບອກ")]), tr("Counted today", "ນັບໄດ້ມື້ນີ້"), ...(blind ? [] : [tr("Difference", "ຜົນຕ່າງ")]), tr("Last saved count", "ການນັບທີ່ບັນທຶກ")]}>
            {(sheet.data ?? []).length === 0 && <EmptyRow cols={5}>{tr("Nothing stocked at this outlet.", "ຈຸດນີ້ບໍ່ມີສະຕັອກ.")}</EmptyRow>}
            {(sheet.data ?? []).map((r) => {
              const v = typed[r.item_id];
              const d = v === undefined || v === "" ? null : Number(v) - r.system;
              return (
                <tr key={r.item_id}>
                  <td><b>{r.name}</b></td>
                  {!blind && <td className="mono">{qty(r.system)} {r.unit}</td>}
                  <td><input type="number" min={0} className="fin-num wide" value={v ?? ""} onChange={(e) => setTyped({ ...typed, [r.item_id]: e.target.value })} placeholder={r.unit} /></td>
                  {!blind && <td className={`mono ${d == null ? "" : Math.abs(d) < 0.0005 ? "c-moss" : "c-clay"}`}>{d == null ? "—" : Math.abs(d) < 0.0005 ? "✓" : `${d > 0 ? "+" : ""}${qty(d)}`}</td>}
                  <td className="hint">{r.counted != null ? `${qty(r.counted)} · ${fmtDate(r.counted_on)}` : "—"}</td>
                </tr>
              );
            })}
          </Table>
          <div className="modal-actions">
            <button type="button" className="submit-btn" disabled={save.isPending || !Object.values(typed).some((v) => v !== "")} onClick={submit}>{tr("Save today's count", "ບັນທຶກການນັບມື້ນີ້")}</button>
          </div>
        </DataState>
      )}
    </div>
  );
}
