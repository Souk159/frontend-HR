"use client";

import { useState } from "react";
import { DataState, Field, Lede, Modal, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate } from "@/lib/format";
import { useFoState, useRoomStatus, type FoState, type Room, type RoomStatus } from "@/features/frontoffice/api";
import { RoomChip, roomStatusLabel } from "@/features/frontoffice/ui";

const ORDER: RoomStatus[] = ["ready", "dirty", "check", "ooo", "closed"];

/** v249 fo-status: every room by status. Front Office marks a room Out of order (with a reason) or Closed for N days, and puts it back in service. */
export default function FoRoomStatus() {
  const s = useFoState();
  const [filter, setFilter] = useState<RoomStatus | "">("");
  const [open, setOpen] = useState<Room | null>(null);
  const st = s.data;
  const rooms = (st?.rooms ?? []).filter((r) => !filter || r.status === filter);
  const count = (x: RoomStatus) => (st?.rooms ?? []).filter((r) => r.status === x).length;
  const typeName = (id: string) => st?.types.find((t) => t.id === id)?.name ?? "";
  const guest = (r: Room) => st?.reservations.find((x) => x.room_id === r.id && x.status === "checked_in")?.guest;
  return (
    <div className="subview">
      <Lede>{tr("Every room and where it stands. Front Office can take a room out of order or close it for some days, and bring it back into service.", "ທຸກຫ້ອງ ແລະ ສະຖານະ. ພະແນກຕ້ອນຮັບ ສາມາດປິດຫ້ອງ (ເສຍ ຫຼື ປິດຈັກມື້) ແລະ ເປີດຄືນໄດ້.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        <div className="fo-actions" style={{ marginBottom: 12 }}>
          <button type="button" className={`mini-btn${filter === "" ? " primary" : ""}`} onClick={() => setFilter("")}>{tr("All", "ທັງໝົດ")} · {st?.rooms.length ?? 0}</button>
          {ORDER.map((x) => (
            <button type="button" key={x} className={`mini-btn${filter === x ? " primary" : ""}`} onClick={() => setFilter(x)}>{roomStatusLabel(x)} · {count(x)}</button>
          ))}
        </div>
        <div className="room-grid">
          {rooms.map((r) => (
            <button type="button" key={r.id} className={`room-card rs-${r.status}`} onClick={() => setOpen(r)}>
              <b>{r.room_no}</b>
              <span className="hint">{typeName(r.room_type_id)}</span>
              <RoomChip status={r.status} />
              {guest(r) && <span className="hint">👤 {guest(r)}</span>}
              {r.note && <span className="hint">{r.note}</span>}
              {r.closed_until && <span className="hint">{tr("until", "ຮອດ")} {fmtDate(r.closed_until)}</span>}
            </button>
          ))}
        </div>
      </DataState>
      {st && open && <StatusModal st={st} room={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function StatusModal({ st, room, onClose }: { st: FoState; room: Room; onClose: () => void }) {
  const dlg = useDialogs();
  const set = useRoomStatus();
  const [note, setNote] = useState("");
  const [days, setDays] = useState("1");
  const fo = st.is_fo;
  async function go(to: RoomStatus, extra?: { note?: string; days?: number }) {
    try {
      await set.mutateAsync({ id: room.id, to, ...extra });
      dlg.success(tr("Room updated", "ອັບເດດຫ້ອງແລ້ວ"), `${room.room_no} → ${roomStatusLabel(to)}`);
      onClose();
    } catch (e) {
      dlg.error(tr("Could not change the room", "ປ່ຽນຫ້ອງບໍ່ໄດ້"), e);
    }
  }
  const s = room.status;
  return (
    <Modal open onClose={onClose} title={`${tr("Room", "ຫ້ອງ")} ${room.room_no}`}>
      <p><RoomChip status={s} /> {room.cleaned_by && <span className="hint">· {tr("cleaned by", "ທຳຄວາມສະອາດໂດຍ")} {room.cleaned_by}</span>}</p>
      {!fo && <p className="hint">{tr("Only Front Office can change this room's status here. Clean dirty rooms under “Rooms to clean”.", "ມີແຕ່ພະແນກຕ້ອນຮັບປ່ຽນສະຖານະນີ້ໄດ້. ຫ້ອງທີ່ຕ້ອງທຳຄວາມສະອາດ ໃຫ້ໄປທີ່ “ຫ້ອງທີ່ຕ້ອງທຳຄວາມສະອາດ”.")}</p>}
      {fo && (
        <>
          {(s === "ooo" || s === "closed" || s === "check") && (
            <button type="button" className="mini-btn" disabled={set.isPending} onClick={() => go("dirty")}>{s === "check" ? tr("↩ Send back to housekeeping", "↩ ສົ່ງຄືນແມ່ບ້ານ") : tr("↩ Back in service (to clean)", "↩ ເປີດໃຊ້ຄືນ (ໃຫ້ທຳຄວາມສະອາດ)")}</button>
          )}
          {s === "check" && (
            <button type="button" className="mini-btn primary" disabled={set.isPending} onClick={() => go("ready")} style={{ marginLeft: 6 }}>{tr("✓ Inspected — Ready", "✓ ກວດແລ້ວ — ພ້ອມ")}</button>
          )}
          {s !== "ooo" && (
            <div className="card" style={{ marginTop: 12 }}>
              <Field label={tr("Out of order — why?", "ເສຍ — ເພາະຫຍັງ?")}><input value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr("e.g. AC broken", "ເຊັ່ນ ແອເພ")} /></Field>
              <button type="button" className="mini-btn danger" disabled={set.isPending || !note.trim()} onClick={() => go("ooo", { note })}>{tr("Mark out of order", "ໝາຍວ່າເສຍ")}</button>
            </div>
          )}
          {s !== "closed" && s !== "ooo" && (
            <div className="card" style={{ marginTop: 12 }}>
              <Field label={tr("Close for how many days?", "ປິດຈັກມື້?")}><input type="number" min={1} max={365} value={days} onChange={(e) => setDays(e.target.value)} /></Field>
              <button type="button" className="mini-btn" disabled={set.isPending || !(Number(days) >= 1)} onClick={() => go("closed", { note, days: Number(days) })}>{tr("Close the room", "ປິດຫ້ອງ")}</button>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
