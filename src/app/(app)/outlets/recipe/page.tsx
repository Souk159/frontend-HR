"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, Tag, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak } from "@/lib/format";
import { useCatalog, useMenu, useOtherRequests, useRecipe, useRequestRecipe, type MenuItem } from "@/features/outlets/api";
import { OutletFilter, RequestsTable, fcTone } from "@/features/outlets/fnb";

/** v249 Food recipe & costing: cost each dish from Inventory's catalog; a recipe change goes for approval. */
export default function RecipePage() {
  const [outlet, setOutlet] = useState("");
  const [q, setQ] = useState("");
  const menu = useMenu(outlet);
  const reqs = useOtherRequests("fnb", true, "recipe_change");
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const s = q.trim().toLowerCase();
  const rows = (menu.data ?? []).filter((m) => !s || m.name.toLowerCase().includes(s));
  return (
    <div className="subview">
      <Lede>{tr("Cost each dish from its ingredients. Ingredients can only be picked from Inventory's stock list — selling the dish deducts each ingredient from the outlet's stock automatically.", "ຄິດຕົ້ນທຶນແຕ່ລະເມນູຈາກວັດຖຸດິບ. ວັດຖຸດິບເລືອກໄດ້ສະເພາະຈາກລາຍການສາງ — ເມື່ອຂາຍເມນູ ລະບົບຈະຕັດວັດຖຸດິບອອກຈາກສະຕັອກຂອງຈຸດຂາຍອັດຕະໂນມັດ.")}</Lede>
      <div className="land-row">
        <Field label={tr("Search menu items", "ຊອກຫາເມນູ")} grow={2}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍" /></Field>
        <Field label={tr("Outlet", "ຈຸດຂາຍ")}><OutletFilter value={outlet} onChange={setOutlet} allLabel={tr("All outlets", "ທຸກຈຸດ")} /></Field>
      </div>
      <DataState loading={menu.isLoading} error={menu.error}>
        <Table head={[tr("Menu item", "ເມນູ"), tr("Recipe cost", "ຕົ້ນທຶນສູດ"), tr("Menu price", "ລາຄາຂາຍ"), tr("Food cost %", "% ຕົ້ນທຶນອາຫານ"), ""]}>
          {rows.length === 0 && <EmptyRow cols={5}>{tr("No menu items.", "ບໍ່ມີເມນູ.")}</EmptyRow>}
          {rows.map((m) => {
            const cost = m.has_recipe ? m.recipe_cost : m.cost;
            const pct = m.price ? (cost / m.price) * 100 : 0;
            return (
              <tr key={m.id}>
                <td>
                  <b>{m.name}</b>
                  <div className="hint">{m.has_recipe ? m.category : tr("No recipe yet — using the estimated cost", "ຍັງບໍ່ມີສູດ — ໃຊ້ຕົ້ນທຶນປະມານ")}</div>
                </td>
                <td className="mono">{lak(cost)}</td>
                <td className="mono">{lak(m.price)}</td>
                <td className="mono"><b className={fcTone(pct)}>{pct.toFixed(1)}%</b></td>
                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  {m.pending_recipe && <Tag kind="pending">{tr("Change waiting", "ລໍຖ້າອະນຸມັດ")}</Tag>}{" "}
                  <button type="button" className="mini-btn" disabled={m.pending_recipe} onClick={() => setEditing(m)}>{tr("Edit recipe", "ແກ້ສູດ")}</button>
                </td>
              </tr>
            );
          })}
        </Table>
      </DataState>
      <p className="hint" style={{ marginTop: 10 }}>{tr("Green is under 28% food cost, gold 28–35%, red above 35%. The recipe stores only ingredient quantities — each ingredient's cost is Inventory's latest receiving price, so it updates when new stock is received.", "ສີຂຽວ: ຕ່ຳກວ່າ 28%, ສີທອງ: 28–35%, ສີແດງ: ເກີນ 35%. ສູດເກັບແຕ່ປະລິມານ — ລາຄາແຕ່ລະວັດຖຸດິບ ແມ່ນລາຄາຮັບເຂົ້າສາງຫຼ້າສຸດ ຈຶ່ງອັບເດດເອງເມື່ອຮັບສິນຄ້າໃໝ່.")}</p>
      <h3 className="dash-h" style={{ marginTop: 20 }}>{tr("Recipe changes", "ການປ່ຽນສູດ")}</h3>
      <DataState loading={reqs.isLoading} error={reqs.error}>
        <RequestsTable rows={reqs.data ?? []} showType={false} />
      </DataState>
      <Modal wide open={!!editing} onClose={() => setEditing(null)} title={editing ? tr(`Recipe — ${editing.name}`, `ສູດ — ${editing.name}`) : ""}>
        {editing && <RecipeEditor key={editing.id} m={editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

type Draft = { item_id: string; qty: string };

function RecipeEditor({ m, onDone }: { m: MenuItem; onDone: () => void }) {
  const dlg = useDialogs();
  const cat = useCatalog();
  const cur = useRecipe(m.id);
  const send = useRequestRecipe();
  const [draft, setDraft] = useState<Draft[] | null>(null);
  const lines: Draft[] = draft ?? (cur.data ?? []).map((l) => ({ item_id: l.item_id, qty: String(l.qty) }));
  const item = (id: string) => (cat.data ?? []).find((i) => i.id === id);
  const cost = lines.reduce((a, l) => a + (Number(l.qty) || 0) * (item(l.item_id)?.cost ?? 0), 0);
  const set = (k: number, v: Partial<Draft>) => setDraft(lines.map((l, i) => (i === k ? { ...l, ...v } : l)));
  async function submit() {
    try {
      const r = await send.mutateAsync({ id: m.id, lines: lines.filter((l) => l.item_id && Number(l.qty) > 0).map((l) => ({ item_id: l.item_id, qty: Number(l.qty) })) });
      dlg.success(r.status === "approved" ? tr("Recipe saved", "ບັນທຶກສູດແລ້ວ") : tr(`Recipe change for ${m.name} sent for approval`, `ສົ່ງການປ່ຽນສູດ ${m.name} ຂໍອະນຸມັດແລ້ວ`));
      onDone();
    } catch (e) {
      dlg.error(tr("Could not send", "ສົ່ງບໍ່ໄດ້"), e);
    }
  }
  return (
    <DataState loading={cat.isLoading || cur.isLoading} error={cat.error ?? cur.error}>
      {(cat.data ?? []).length === 0 ? (
        <p className="empty">{tr("Inventory's stock list is empty — ask Inventory to add the ingredients first.", "ລາຍການສາງຍັງຫວ່າງ — ໃຫ້ສາງເພີ່ມວັດຖຸດິບກ່ອນ.")}</p>
      ) : (
        <>
          <Table head={[tr("Ingredient (from stock)", "ວັດຖຸດິບ (ຈາກສາງ)"), tr("Qty per dish", "ປະລິມານຕໍ່ຈານ"), tr("Cost", "ຕົ້ນທຶນ"), ""]}>
            {lines.length === 0 && <EmptyRow cols={4}>{tr("No ingredients yet.", "ຍັງບໍ່ມີວັດຖຸດິບ.")}</EmptyRow>}
            {lines.map((l, k) => {
              const it = item(l.item_id);
              return (
                <tr key={k}>
                  <td>
                    <select className="table-input" value={l.item_id} onChange={(e) => set(k, { item_id: e.target.value })}>
                      <option value="">{tr("— pick —", "— ເລືອກ —")}</option>
                      {(cat.data ?? []).map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
                    </select>
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <input className="table-input mono" style={{ width: 90, textAlign: "right" }} type="number" step="any" min={0} value={l.qty} onChange={(e) => set(k, { qty: e.target.value })} /> {it?.unit}
                  </td>
                  <td className="mono">{lak((Number(l.qty) || 0) * (it?.cost ?? 0))}</td>
                  <td style={{ textAlign: "right" }}><button type="button" className="mini-btn danger" onClick={() => setDraft(lines.filter((_, i) => i !== k))}>✕</button></td>
                </tr>
              );
            })}
            <tr>
              <td colSpan={2}><b>{tr("Recipe cost", "ຕົ້ນທຶນສູດ")}</b></td>
              <td className="mono"><b>{lak(cost)}</b></td>
              <td />
            </tr>
          </Table>
          <button type="button" className="mini-btn" style={{ marginTop: 10 }} onClick={() => setDraft([...lines, { item_id: "", qty: "0.1" }])}>+ {tr("Add ingredient", "ເພີ່ມວັດຖຸດິບ")}</button>
          <p className="hint">
            {tr(`Menu price ${lak(m.price)} · food cost `, `ລາຄາຂາຍ ${lak(m.price)} · ຕົ້ນທຶນອາຫານ `)}
            <b className={fcTone(m.price ? (cost / m.price) * 100 : 0)}>{m.price ? ((cost / m.price) * 100).toFixed(1) : 0}%</b>
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", alignItems: "center", marginTop: 12 }}>
            <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
            <button type="button" className="submit-btn" disabled={send.isPending || lines.some((l) => !l.item_id)} onClick={submit}>{tr("Send recipe for approval", "ສົ່ງສູດຂໍອະນຸມັດ")}</button>
          </div>
        </>
      )}
    </DataState>
  );
}
