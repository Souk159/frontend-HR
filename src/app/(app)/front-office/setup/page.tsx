"use client";

import { useState } from "react";
import { DataState, Field, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak } from "@/lib/format";
import { useFoState, useRemoveRoom, useSaveRoom, useSaveType, type FoState, type Room, type RoomType } from "@/features/frontoffice/api";
import { RoomChip } from "@/features/frontoffice/ui";

/** v249 fo-setup: room types and the rooms of each type. */
export default function FoSetup() {
  const s = useFoState();
  const st = s.data;
  return (
    <div className="subview">
      <Lede>{tr("Set up the resort's room types, then the rooms that belong to each type. A room with bookings can't be removed.", "ຕັ້ງປະເພດຫ້ອງຂອງຣີສອດ ແລ້ວເພີ່ມຫ້ອງໃນແຕ່ລະປະເພດ. ຫ້ອງທີ່ມີການຈອງ ລຶບບໍ່ໄດ້.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        {st && (
          <>
            {st.is_fo && <TypeForm />}
            {st.types.map((t) => <TypeRooms key={t.id} st={st} t={t} />)}
          </>
        )}
      </DataState>
    </div>
  );
}

function TypeForm({ t, onDone }: { t?: RoomType; onDone?: () => void }) {
  const dlg = useDialogs();
  const save = useSaveType();
  const [name, setName] = useState(t?.name ?? "");
  const [base, setBase] = useState(t ? String(t.base_rate) : "");
  const [bf, setBf] = useState(t ? String(t.breakfast) : "0");
  async function submit() {
    try {
      await save.mutateAsync({ id: t?.id, name: name.trim(), base_rate: Number(base), breakfast: Number(bf) || 0 });
      dlg.success(t ? tr("Room type saved", "ບັນທຶກປະເພດຫ້ອງແລ້ວ") : tr("Room type added", "ເພີ່ມປະເພດຫ້ອງແລ້ວ"), name.trim());
      if (!t) { setName(""); setBase(""); setBf("0"); }
      onDone?.();
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className={t ? "" : "card"} style={t ? undefined : { marginBottom: 14 }}>
      {!t && <h3 className="dash-h">{tr("Add a room type", "ເພີ່ມປະເພດຫ້ອງ")}</h3>}
      <div className="fo-form">
        <Field label={tr("Name", "ຊື່")}><input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("e.g. Deluxe", "ເຊັ່ນ Deluxe")} /></Field>
        <Field label={tr("Base rate / night (₭)", "ລາຄາພື້ນຖານ / ຄືນ (₭)")}><input type="number" min={0} value={base} onChange={(e) => setBase(e.target.value)} /></Field>
        <Field label={tr("Breakfast / night (₭)", "ອາຫານເຊົ້າ / ຄືນ (₭)")}><input type="number" min={0} value={bf} onChange={(e) => setBf(e.target.value)} /></Field>
        <button type="button" className="mini-btn primary" disabled={save.isPending || !name.trim() || !(Number(base) > 0)} onClick={submit}>{t ? tr("Save", "ບັນທຶກ") : `+ ${tr("Add", "ເພີ່ມ")}`}</button>
        {t && <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>}
      </div>
    </div>
  );
}

function TypeRooms({ st, t }: { st: FoState; t: RoomType }) {
  const dlg = useDialogs();
  const save = useSaveRoom();
  const rm = useRemoveRoom();
  const [edit, setEdit] = useState(false);
  const [no, setNo] = useState("");
  const rooms = st.rooms.filter((r) => r.room_type_id === t.id).sort((a, b) => a.room_no.localeCompare(b.room_no, undefined, { numeric: true }));
  const fo = st.is_fo;
  async function addRoom() {
    try {
      await save.mutateAsync({ room_no: no.trim(), room_type_id: t.id });
      setNo("");
    } catch (e) {
      dlg.error(tr("Could not add the room", "ເພີ່ມຫ້ອງບໍ່ໄດ້"), e);
    }
  }
  async function remove(r: Room) {
    if (!window.confirm(tr(`Remove room ${r.room_no}?`, `ລຶບຫ້ອງ ${r.room_no}?`))) return;
    try {
      await rm.mutateAsync(r.id);
    } catch (e) {
      dlg.error(tr("Could not remove the room", "ລຶບຫ້ອງບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="card" style={{ marginBottom: 14 }}>
      <h3 className="dash-h">
        {t.name} <span>{lak(t.base_rate)} · {rooms.length} {tr("rooms", "ຫ້ອງ")}</span>
        {fo && !edit && <button type="button" className="mini-btn" style={{ marginLeft: "auto" }} onClick={() => setEdit(true)}>✎ {tr("Edit", "ແກ້ໄຂ")}</button>}
      </h3>
      {edit && <TypeForm t={t} onDone={() => setEdit(false)} />}
      <Table head={[tr("Room", "ຫ້ອງ"), tr("Status", "ສະຖານະ"), tr("Move to type", "ຍ້າຍປະເພດ"), ""]}>
        {rooms.map((r) => (
          <tr key={r.id}>
            <td><b>{r.room_no}</b></td>
            <td><RoomChip status={r.status} /></td>
            <td>
              {fo ? (
                <select className="inline-input" value={r.room_type_id} onChange={(e) => save.mutate({ id: r.id, room_no: r.room_no, room_type_id: e.target.value }, { onError: (er) => dlg.error(tr("Could not move", "ຍ້າຍບໍ່ໄດ້"), er) })}>
                  {st.types.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
              ) : t.name}
            </td>
            <td style={{ textAlign: "right" }}>{fo && <button type="button" className="mini-btn danger" disabled={rm.isPending} onClick={() => remove(r)}>✕</button>}</td>
          </tr>
        ))}
        {fo && (
          <tr>
            <td><input className="inline-input" value={no} onChange={(e) => setNo(e.target.value)} placeholder={tr("Room no.", "ເລກຫ້ອງ")} onKeyDown={(e) => e.key === "Enter" && no.trim() && addRoom()} /></td>
            <td colSpan={2} />
            <td style={{ textAlign: "right" }}><button type="button" className="mini-btn primary" disabled={save.isPending || !no.trim()} onClick={addRoom}>+ {tr("Add room", "ເພີ່ມຫ້ອງ")}</button></td>
          </tr>
        )}
      </Table>
    </div>
  );
}
