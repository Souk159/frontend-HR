"use client";

import { useState } from "react";
import { DataState, Lede, Modal, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useFoState, useRoomStatus, type FoState, type Room } from "@/features/frontoffice/api";
import { RoomChip } from "@/features/frontoffice/ui";

/** v249 fo-hk: Dirty rooms. The maid opens one, ticks every checklist line, and sends it to Front Office for inspection (Dirty → To check). */
export default function FoHousekeeping() {
  const s = useFoState();
  const [open, setOpen] = useState<Room | null>(null);
  const st = s.data;
  const dirty = (st?.rooms ?? []).filter((r) => r.status === "dirty");
  const typeName = (id: string) => st?.types.find((t) => t.id === id)?.name ?? "";
  return (
    <div className="subview">
      <Lede>{tr("Rooms guests have left. Clean the room, tick every line of the checklist, then send it to Front Office to inspect.", "ຫ້ອງທີ່ແຂກອອກແລ້ວ. ທຳຄວາມສະອາດ, ໝາຍທຸກລາຍການໃນລາຍການກວດ, ແລ້ວສົ່ງໃຫ້ພະແນກຕ້ອນຮັບກວດ.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        {dirty.length === 0 ? (
          <div className="card empty-note">{tr("✓ No rooms waiting to be cleaned.", "✓ ບໍ່ມີຫ້ອງລໍຖ້າທຳຄວາມສະອາດ.")}</div>
        ) : (
          <div className="room-grid">
            {dirty.map((r) => (
              <button type="button" key={r.id} className="room-card" onClick={() => setOpen(r)}>
                <b>{r.room_no}</b>
                <span className="hint">{typeName(r.room_type_id)}</span>
                <RoomChip status={r.status} />
              </button>
            ))}
          </div>
        )}
      </DataState>
      {st && open && <CleanModal st={st} room={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function CleanModal({ st, room, onClose }: { st: FoState; room: Room; onClose: () => void }) {
  const dlg = useDialogs();
  const set = useRoomStatus();
  const all = st.checklist.flatMap((g, gi) => g.items.map((_, ii) => `${gi}.${ii}`));
  const [done, setDone] = useState<Set<string>>(new Set());
  const toggle = (k: string) => setDone((d) => { const n = new Set(d); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  async function send() {
    try {
      await set.mutateAsync({ id: room.id, to: "check" });
      dlg.success(tr("Sent for inspection", "ສົ່ງໃຫ້ກວດແລ້ວ"), `${tr("Room", "ຫ້ອງ")} ${room.room_no}`);
      onClose();
    } catch (e) {
      dlg.error(tr("Could not send", "ສົ່ງບໍ່ໄດ້"), e);
    }
  }
  return (
    <Modal open onClose={onClose} title={`${tr("Clean room", "ທຳຄວາມສະອາດຫ້ອງ")} ${room.room_no}`}>
      {st.checklist.map((g, gi) => (
        <div key={gi} className="check-group">
          <h4>{g.header}</h4>
          {g.items.map((it, ii) => {
            const k = `${gi}.${ii}`;
            return (
              <label key={k} className="check-inline">
                <input type="checkbox" checked={done.has(k)} onChange={() => toggle(k)} /> {it}
              </label>
            );
          })}
        </div>
      ))}
      <div className="fo-actions" style={{ justifyContent: "space-between", marginTop: 12 }}>
        <span className="hint">{done.size} / {all.length}</span>
        <button type="button" className="mini-btn primary" disabled={set.isPending || done.size < all.length} onClick={send}>{tr("✓ Done — send to inspect", "✓ ແລ້ວ — ສົ່ງໃຫ້ກວດ")}</button>
      </div>
    </Modal>
  );
}
