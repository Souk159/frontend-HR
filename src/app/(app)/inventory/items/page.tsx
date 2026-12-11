"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak } from "@/lib/format";
import { useCreateItem, useInvItems, useUpdateItem, type InvItem, type ItemInput } from "@/features/inventory/api";
import { ItemFields, qty } from "@/features/inventory/components";

/** The group's item catalog — one list for every outlet. */
export default function ItemsPage() {
  const items = useInvItems();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<InvItem | "new" | null>(null);
  const rows = (items.data ?? []).filter((i) => !q.trim() || `${i.name} ${i.name_lo} ${i.barcode} ${i.category}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="subview">
      <Lede>{tr("One catalog for the whole group — every outlet's stock uses these items. New items can also be added while receiving goods.", "ລາຍການສິນຄ້າດຽວ ສຳລັບທັງກຸ່ມ — ສະຕັອກທຸກຈຸດໃຊ້ລາຍການນີ້. ເພີ່ມສິນຄ້າໃໝ່ຕອນຮັບສິນຄ້າກໍໄດ້.")}</Lede>
      <div className="land-row">
        <Field label={tr("Search", "ຊອກຫາ")} grow={2}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Name, barcode or category…", "ຊື່, ບາໂຄດ ຫຼື ໝວດ…")} /></Field>
        <div className="fin-actions"><button type="button" className="submit-btn" onClick={() => setEditing("new")}>+ {tr("New item", "ສິນຄ້າໃໝ່")}</button></div>
      </div>
      <DataState loading={items.isLoading} error={items.error}>
        <Table head={[tr("Item", "ສິນຄ້າ"), tr("Unit", "ຫົວໜ່ວຍ"), tr("Barcode", "ບາໂຄດ"), tr("Category", "ໝວດ"), tr("Last cost", "ຕົ້ນທຶນລ່າສຸດ"), tr("Default minimum", "ຂັ້ນຕ່ຳ"), tr("On hand (all outlets)", "ມີທັງໝົດ"), ""]}>
          {rows.length === 0 && <EmptyRow cols={8}>{tr("No items yet.", "ຍັງບໍ່ມີສິນຄ້າ.")}</EmptyRow>}
          {rows.map((i) => (
            <tr key={i.id}>
              <td><b>{i.name}</b>{i.name_lo && <div className="hint">{i.name_lo}</div>}{i.kind === "raw" && <div className="hint">{tr("Kitchen ingredient", "ວັດຖຸດິບຄົວ")}</div>}</td>
              <td>{i.unit}</td>
              <td className="mono">{i.barcode || "—"}</td>
              <td>{i.category || "—"}</td>
              <td className="mono">{lak(i.last_cost)}</td>
              <td className="mono">{i.default_min ? qty(i.default_min) : "—"}</td>
              <td className="mono">{qty(i.on_hand)}</td>
              <td style={{ textAlign: "right" }}><button type="button" className="mini-btn" onClick={() => setEditing(i)}>{tr("Edit", "ແກ້ໄຂ")}</button></td>
            </tr>
          ))}
        </Table>
      </DataState>
      <Modal wide open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? tr("New item", "ສິນຄ້າໃໝ່") : editing ? editing.name : ""}>
        {editing && <ItemForm key={editing === "new" ? "new" : editing.id} item={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

function ItemForm({ item, onDone }: { item: InvItem | null; onDone: () => void }) {
  const dlg = useDialogs();
  const create = useCreateItem();
  const update = useUpdateItem();
  const [v, setV] = useState<ItemInput>(
    item
      ? { name: item.name, name_lo: item.name_lo, unit: item.unit, barcode: item.barcode, category: item.category, kind: item.kind, last_cost: item.last_cost, default_min: item.default_min }
      : { name: "", name_lo: "", unit: "piece", barcode: "", category: "", kind: "goods", last_cost: 0, default_min: 0 },
  );
  async function save() {
    try {
      if (item) await update.mutateAsync({ id: item.id, ...v });
      else await create.mutateAsync(v);
      onDone();
      dlg.success(tr("Saved", "ບັນທຶກແລ້ວ"), v.name);
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <ItemFields v={v} set={setV} />
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
        <button type="button" className="submit-btn" disabled={!v.name.trim() || create.isPending || update.isPending} onClick={save}>{tr("Save", "ບັນທຶກ")}</button>
      </div>
    </div>
  );
}
