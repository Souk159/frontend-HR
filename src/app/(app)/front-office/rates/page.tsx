"use client";

import { useState } from "react";
import { DataState, Field, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak } from "@/lib/format";
import { useAddPlan, useFoState, useRemovePlan, useSaveType, useSetPlan, type FoState, type RatePlan, type RoomType } from "@/features/frontoffice/api";

/** v249 fo-rates: each room type's base rate and breakfast, plus extra price headers (e.g. per OTA source) that a booking can pick. */
export default function FoRates() {
  const s = useFoState();
  const st = s.data;
  return (
    <div className="subview">
      <Lede>{tr("Each room type has a base rate and a breakfast price. Add price headers (for a channel, a season, a promotion) that a booking can choose instead of the base rate.", "ແຕ່ລະປະເພດຫ້ອງ ມີລາຄາພື້ນຖານ ແລະ ລາຄາອາຫານເຊົ້າ. ເພີ່ມຫົວລາຄາ (ຕາມຊ່ອງທາງ, ລະດູ, ໂປຣໂມຊັນ) ໃຫ້ການຈອງເລືອກແທນລາຄາພື້ນຖານໄດ້.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        {st && st.types.length === 0 && <div className="card empty-note">{tr("No room types yet — add one under Room setup.", "ຍັງບໍ່ມີປະເພດຫ້ອງ — ເພີ່ມໃນ ຕັ້ງຄ່າຫ້ອງ.")}</div>}
        {st?.types.map((t) => <TypeRates key={t.id + t.base_rate + t.breakfast} st={st} t={t} />)}
      </DataState>
    </div>
  );
}

function TypeRates({ st, t }: { st: FoState; t: RoomType }) {
  const dlg = useDialogs();
  const save = useSaveType();
  const add = useAddPlan();
  const rm = useRemovePlan();
  const [base, setBase] = useState(String(t.base_rate));
  const [bf, setBf] = useState(String(t.breakfast));
  const [name, setName] = useState("");
  const [source, setSource] = useState("");
  const [price, setPrice] = useState("");
  const rooms = st.rooms.filter((r) => r.room_type_id === t.id).length;
  const fo = st.is_fo;
  async function saveType() {
    try {
      await save.mutateAsync({ id: t.id, name: t.name, base_rate: Number(base), breakfast: Number(bf) || 0 });
      dlg.success(tr("Rates saved", "ບັນທຶກລາຄາແລ້ວ"), t.name);
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  async function addPlan() {
    try {
      await add.mutateAsync({ type_id: t.id, name: name.trim(), source, price: Number(price) });
      setName("");
      setPrice("");
    } catch (e) {
      dlg.error(tr("Could not add the price header", "ເພີ່ມຫົວລາຄາບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="card" style={{ marginBottom: 14 }}>
      <h3 className="dash-h">{t.name} <span>{rooms} {tr("rooms", "ຫ້ອງ")}</span></h3>
      <div className="fo-form">
        <Field label={tr("Base rate / night (₭)", "ລາຄາພື້ນຖານ / ຄືນ (₭)")}><input type="number" min={0} value={base} disabled={!fo} onChange={(e) => setBase(e.target.value)} /></Field>
        <Field label={tr("Breakfast / night (₭)", "ອາຫານເຊົ້າ / ຄືນ (₭)")}><input type="number" min={0} value={bf} disabled={!fo} onChange={(e) => setBf(e.target.value)} /></Field>
        {fo && <button type="button" className="mini-btn primary" disabled={save.isPending || !(Number(base) > 0)} onClick={saveType}>{tr("Save", "ບັນທຶກ")}</button>}
      </div>
      <Table head={[tr("Price header", "ຫົວລາຄາ"), tr("Source", "ແຫຼ່ງ"), tr("Price / night", "ລາຄາ / ຄືນ"), ""]}>
        {t.plans.map((p) => <PlanRow key={p.id + p.price} p={p} fo={fo} onRemove={() => rm.mutate(p.id, { onError: (e) => dlg.error(tr("Could not remove", "ລຶບບໍ່ໄດ້"), e) })} />)}
        {fo && (
          <tr>
            <td><input className="inline-input" value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("e.g. Agoda", "ເຊັ່ນ Agoda")} /></td>
            <td>
              <select className="inline-input" value={source} onChange={(e) => setSource(e.target.value)}>
                <option value="">—</option>
                {st.sources.map((x) => <option key={x.id} value={x.name}>{x.name}</option>)}
              </select>
            </td>
            <td><input className="inline-input" type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /></td>
            <td style={{ textAlign: "right" }}><button type="button" className="mini-btn primary" disabled={add.isPending || !name.trim() || !(Number(price) > 0)} onClick={addPlan}>+ {tr("Add", "ເພີ່ມ")}</button></td>
          </tr>
        )}
      </Table>
    </div>
  );
}

function PlanRow({ p, fo, onRemove }: { p: RatePlan; fo: boolean; onRemove: () => void }) {
  const dlg = useDialogs();
  const set = useSetPlan();
  const [price, setPrice] = useState(String(p.price));
  const changed = Number(price) !== p.price;
  return (
    <tr>
      <td>{p.name}{p.is_base && <span className="hint"> · {tr("base", "ພື້ນຖານ")}</span>}</td>
      <td>{p.source || "—"}</td>
      <td>{fo && !p.is_base ? <input className="inline-input" type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /> : <span className="mono">{lak(p.price)}</span>}</td>
      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
        {fo && changed && (
          <button type="button" className="mini-btn primary" disabled={set.isPending || !(Number(price) > 0)} onClick={() => set.mutate({ id: p.id, price: Number(price) }, { onError: (e) => dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e) })}>{tr("Save", "ບັນທຶກ")}</button>
        )}
        {fo && !p.is_base && <button type="button" className="mini-btn danger" onClick={() => window.confirm(tr(`Remove ${p.name}?`, `ລຶບ ${p.name}?`)) && onRemove()}>✕</button>}
      </td>
    </tr>
  );
}
