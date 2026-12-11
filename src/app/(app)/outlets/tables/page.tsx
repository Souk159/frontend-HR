"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table, Tag, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useDeleteTable, useEditTable, useMgrOutlets, useOtherRequests, usePosTables, useRequestTable, type PosTable } from "@/features/outlets/api";
import { OutletFilter, RequestsTable } from "@/features/outlets/fnb";

type Edit = { name: string; zone: string; outlet_id: string; seats: string };

/** v249 Edit table: rename / move a table at once; a brand-new table needs GM approval. */
export default function TablesPage() {
  const dlg = useDialogs();
  const [outlet, setOutlet] = useState("");
  const tables = usePosTables(outlet);
  const all = usePosTables("");
  const outlets = useMgrOutlets();
  const reqs = useOtherRequests("fnb", true, "new_table");
  const save = useEditTable();
  const del = useDeleteTable();
  const add = useRequestTable();
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const allZones = [...new Set((all.data ?? []).map((t) => t.zone).filter(Boolean))].sort();
  const firstOutlet = (all.data ?? [])[0]?.outlet_id ?? outlets.data?.[0]?.id ?? "";
  const [n, setN] = useState({ name: "", zone: "", seats: "4", outlet_id: "" });
  const nOutlet = n.outlet_id || firstOutlet;
  const nZone = n.zone || allZones[0] || "";

  const e = (t: PosTable): Edit => edits[t.id] ?? { name: t.name, zone: t.zone, outlet_id: t.outlet_id, seats: String(t.seats) };
  const set = (t: PosTable, v: Partial<Edit>) => setEdits({ ...edits, [t.id]: { ...e(t), ...v } });
  async function saveRow(t: PosTable) {
    const v = e(t);
    try {
      await save.mutateAsync({ id: t.id, name: v.name, zone: v.zone, outlet_id: v.outlet_id, seats: Number(v.seats) || 4 });
      const rest = { ...edits };
      delete rest[t.id];
      setEdits(rest);
      dlg.success(tr("Table saved", "ບັນທຶກໂຕະແລ້ວ"));
    } catch (err) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), err);
    }
  }
  async function remove(t: PosTable) {
    if (!window.confirm(tr(`Delete table ${t.name}?`, `ລຶບໂຕະ ${t.name}?`))) return;
    try {
      await del.mutateAsync(t.id);
      dlg.success(tr(`${t.name} deleted`, `ລຶບ ${t.name} ແລ້ວ`));
    } catch (err) {
      dlg.error(tr("Could not delete", "ລຶບບໍ່ໄດ້"), err);
    }
  }
  async function request() {
    try {
      const r = await add.mutateAsync({ name: n.name, zone: nZone, outlet_id: nOutlet, seats: Number(n.seats) || 4 });
      dlg.success(r.status === "approved" ? tr("Table added", "ເພີ່ມໂຕະແລ້ວ") : tr("Sent to the GM for approval", "ສົ່ງໃຫ້ GM ອະນຸມັດແລ້ວ"));
      setN({ ...n, name: "" });
    } catch (err) {
      dlg.error(tr("Could not send", "ສົ່ງບໍ່ໄດ້"), err);
    }
  }

  const groups = new Map<string, PosTable[]>();
  for (const t of tables.data ?? []) {
    const k = `${t.outlet} · ${t.zone || tr("No zone", "ບໍ່ມີໂຊນ")}`;
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }
  return (
    <div className="subview">
      <Lede>{tr("Rename a table, move it to another zone, or put it under a different outlet — changes apply immediately. Adding a brand-new table needs GM approval first.", "ປ່ຽນຊື່ໂຕະ, ຍ້າຍໂຊນ ຫຼື ຍ້າຍຈຸດຂາຍ — ມີຜົນທັນທີ. ການເພີ່ມໂຕະໃໝ່ ຕ້ອງໃຫ້ GM ອະນຸມັດກ່ອນ.")}</Lede>
      <div className="land-row">
        <Field label={tr("Filter by outlet", "ກັ່ນຕອງຕາມຈຸດຂາຍ")}><OutletFilter value={outlet} onChange={setOutlet} allLabel={tr("All outlets", "ທຸກຈຸດ")} /></Field>
      </div>
      <datalist id="table-zones">{allZones.map((z) => <option key={z} value={z} />)}</datalist>
      <div className="fnb-side">
        <div>
          <DataState loading={tables.isLoading} error={tables.error}>
            {groups.size === 0 && <p className="empty">{tr("No tables yet.", "ຍັງບໍ່ມີໂຕະ.")}</p>}
            {[...groups.entries()].map(([g, list]) => (
              <div key={g} className="card" style={{ marginBottom: 14 }}>
                <h3 className="dash-h">{g}</h3>
                <Table head={[tr("Table number", "ເລກໂຕະ"), tr("Zone", "ໂຊນ"), tr("Outlet", "ຈຸດຂາຍ"), tr("Seats", "ບ່ອນນັ່ງ"), ""]}>
                  {list.map((t) => {
                    const v = e(t);
                    const dirty = !!edits[t.id];
                    return (
                      <tr key={t.id}>
                        <td>
                          <input className="table-input mono" style={{ width: 90 }} value={v.name} onChange={(ev) => set(t, { name: ev.target.value })} />
                          {t.seated && <div><Tag kind="pending">{tr("Guests seated", "ມີແຂກນັ່ງ")}</Tag></div>}
                        </td>
                        <td><input className="table-input" list="table-zones" value={v.zone} onChange={(ev) => set(t, { zone: ev.target.value })} /></td>
                        <td>
                          <select className="table-input" value={v.outlet_id} onChange={(ev) => set(t, { outlet_id: ev.target.value })}>
                            {(outlets.data ?? []).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                          </select>
                        </td>
                        <td><input className="table-input mono" style={{ width: 60 }} type="number" min={1} value={v.seats} onChange={(ev) => set(t, { seats: ev.target.value })} /></td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button type="button" className={`mini-btn${dirty ? " primary" : ""}`} disabled={!dirty || save.isPending} onClick={() => saveRow(t)}>{tr("Save", "ບັນທຶກ")}</button>
                          <button type="button" className="mini-btn danger" disabled={t.seated} title={t.seated ? tr("Guests are seated there — close the bill first", "ມີແຂກນັ່ງ — ປິດບິນກ່ອນ") : ""} onClick={() => remove(t)}>{tr("Delete", "ລຶບ")}</button>
                        </td>
                      </tr>
                    );
                  })}
                  {list.length === 0 && <EmptyRow cols={5}>—</EmptyRow>}
                </Table>
              </div>
            ))}
          </DataState>
        </div>
        <div>
          <div className="card">
            <h3 className="dash-h">{tr("Add a new table", "ເພີ່ມໂຕະໃໝ່")}</h3>
            <Field label={tr("Table number / name", "ເລກ / ຊື່ໂຕະ")}><input value={n.name} onChange={(ev) => setN({ ...n, name: ev.target.value })} placeholder="P-08" /></Field>
            <div className="land-row">
              <Field label={tr("Zone", "ໂຊນ")}><input list="table-zones" value={nZone} onChange={(ev) => setN({ ...n, zone: ev.target.value })} /></Field>
              <Field label={tr("Seats", "ບ່ອນນັ່ງ")}><input type="number" min={1} value={n.seats} onChange={(ev) => setN({ ...n, seats: ev.target.value })} /></Field>
            </div>
            <Field label={tr("Outlet", "ຈຸດຂາຍ")}><OutletFilter value={nOutlet} onChange={(o) => setN({ ...n, outlet_id: o })} /></Field>
            <button type="button" className="submit-btn" style={{ width: "100%" }} disabled={!n.name.trim() || !nOutlet || add.isPending} onClick={request}>{tr("Submit for GM approval", "ສົ່ງໃຫ້ GM ອະນຸມັດ")}</button>
          </div>
        </div>
      </div>
      <h3 className="dash-h" style={{ marginTop: 20 }}>{tr("New table requests", "ຄຳຂໍເພີ່ມໂຕະ")}</h3>
      <DataState loading={reqs.isLoading} error={reqs.error}>
        <RequestsTable rows={reqs.data ?? []} showType={false} />
      </DataState>
    </div>
  );
}
