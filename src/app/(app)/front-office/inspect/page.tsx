"use client";

import { useState } from "react";
import { DataState, Lede, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useFoState, useRoomStatus, useSaveSettings, type ChecklistGroup, type Room } from "@/features/frontoffice/api";

/** v249 fo-inspect: rooms Housekeeping finished. Front Office checks them — Ready to sell, or back to housekeeping. Also edits the cleaning checklist. */
export default function FoInspect() {
  const s = useFoState();
  const set = useRoomStatus();
  const dlg = useDialogs();
  const st = s.data;
  const rooms = (st?.rooms ?? []).filter((r) => r.status === "check");
  const typeName = (id: string) => st?.types.find((t) => t.id === id)?.name ?? "";
  async function go(r: Room, to: "ready" | "dirty") {
    try {
      await set.mutateAsync({ id: r.id, to });
      dlg.success(to === "ready" ? tr("Room is ready", "ຫ້ອງພ້ອມແລ້ວ") : tr("Sent back to housekeeping", "ສົ່ງຄືນແມ່ບ້ານແລ້ວ"), `${tr("Room", "ຫ້ອງ")} ${r.room_no}`);
    } catch (e) {
      dlg.error(tr("Could not change the room", "ປ່ຽນຫ້ອງບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="subview">
      <Lede>{tr("Rooms housekeeping has cleaned. Walk the room: mark it Ready to sell, or send it back.", "ຫ້ອງທີ່ແມ່ບ້ານທຳຄວາມສະອາດແລ້ວ. ກວດຫ້ອງ: ໝາຍ ພ້ອມຂາຍ ຫຼື ສົ່ງຄືນ.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        {rooms.length === 0 ? (
          <div className="card empty-note">{tr("✓ No rooms waiting for inspection.", "✓ ບໍ່ມີຫ້ອງລໍຖ້າກວດ.")}</div>
        ) : (
          <div className="room-grid">
            {rooms.map((r) => (
              <div key={r.id} className="room-card">
                <b>{r.room_no}</b>
                <span className="hint">{typeName(r.room_type_id)}{r.cleaned_by ? ` · ${r.cleaned_by}` : ""}</span>
                <div className="fo-actions">
                  <button type="button" className="mini-btn primary" disabled={set.isPending} onClick={() => go(r, "ready")}>{tr("✓ Ready", "✓ ພ້ອມ")}</button>
                  <button type="button" className="mini-btn" disabled={set.isPending} onClick={() => go(r, "dirty")}>{tr("↩ Back", "↩ ສົ່ງຄືນ")}</button>
                </div>
              </div>
            ))}
          </div>
        )}
        {st?.is_fo && <ChecklistEditor key={JSON.stringify(st.checklist)} initial={st.checklist} />}
      </DataState>
    </div>
  );
}

function ChecklistEditor({ initial }: { initial: ChecklistGroup[] }) {
  const dlg = useDialogs();
  const save = useSaveSettings();
  const [text, setText] = useState(() => initial.map((g) => [`# ${g.header}`, ...g.items].join("\n")).join("\n\n"));
  function parse(): ChecklistGroup[] {
    const out: ChecklistGroup[] = [];
    for (const raw of text.split("\n")) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith("#")) out.push({ header: line.replace(/^#+\s*/, ""), items: [] });
      else {
        if (!out.length) out.push({ header: tr("Room", "ຫ້ອງ"), items: [] });
        out[out.length - 1].items.push(line);
      }
    }
    return out.filter((g) => g.header || g.items.length);
  }
  async function submit() {
    try {
      await save.mutateAsync({ checklist: parse() });
      dlg.success(tr("Checklist saved", "ບັນທຶກລາຍການກວດແລ້ວ"), "");
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h3 className="dash-h">{tr("Cleaning checklist", "ລາຍການກວດການທຳຄວາມສະອາດ")}</h3>
      <p className="hint">{tr("One line per item. Start a line with # for a section heading.", "ໜຶ່ງແຖວຕໍ່ໜຶ່ງລາຍການ. ຂຶ້ນຕົ້ນດ້ວຍ # ເພື່ອເປັນຫົວຂໍ້.")}</p>
      <textarea rows={12} value={text} onChange={(e) => setText(e.target.value)} style={{ width: "100%" }} />
      <button type="button" className="mini-btn primary" disabled={save.isPending} onClick={submit}>{tr("Save checklist", "ບັນທຶກລາຍການກວດ")}</button>
    </div>
  );
}
