"use client";

import { useState } from "react";
import { DataState, Field, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useFoState, useRemoveSource, useSaveSource } from "@/features/frontoffice/api";

/** v249 fo-sources: where bookings come from (walk-in, phone, OTAs…). Built-in sources and ones a booking uses can't be removed. */
export default function FoSources() {
  const s = useFoState();
  const add = useSaveSource();
  const rm = useRemoveSource();
  const dlg = useDialogs();
  const [name, setName] = useState("");
  const fo = !!s.data?.is_fo;
  async function submit() {
    try {
      await add.mutateAsync(name.trim());
      setName("");
    } catch (e) {
      dlg.error(tr("Could not add", "ເພີ່ມບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="subview">
      <Lede>{tr("Where bookings come from. Each booking records its source, which drives revenue by channel.", "ແຫຼ່ງທີ່ມາຂອງການຈອງ. ແຕ່ລະການຈອງບັນທຶກແຫຼ່ງ ເພື່ອລາຍງານລາຍຮັບຕາມຊ່ອງທາງ.")}</Lede>
      {fo && (
        <div className="land-row" style={{ gap: 8, alignItems: "flex-end" }}>
          <Field label={tr("New source", "ແຫຼ່ງໃໝ່")} style={{ maxWidth: 320 }}><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Trip.com" /></Field>
          <button type="button" className="mini-btn primary" style={{ marginBottom: 12 }} disabled={add.isPending || !name.trim()} onClick={submit}>+ {tr("Add", "ເພີ່ມ")}</button>
        </div>
      )}
      <DataState loading={s.isLoading} error={s.error}>
        <Table head={[tr("Source", "ແຫຼ່ງ"), tr("Bookings", "ການຈອງ"), ""]}>
          {s.data?.sources.map((x) => (
            <tr key={x.id}>
              <td><b>{x.name}</b>{x.builtin && <span className="hint"> · {tr("built in", "ມາກັບລະບົບ")}</span>}</td>
              <td className="mono">{x.used}</td>
              <td style={{ textAlign: "right" }}>
                {fo && !x.builtin && x.used === 0 && (
                  <button type="button" className="mini-btn danger" disabled={rm.isPending} onClick={() => window.confirm(tr(`Remove ${x.name}?`, `ລຶບ ${x.name}?`)) && rm.mutate(x.id, { onError: (e) => dlg.error(tr("Could not remove", "ລຶບບໍ່ໄດ້"), e) })}>✕</button>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </DataState>
    </div>
  );
}
