"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { useCustomers } from "@/features/frontoffice/api";

/** v249 fo-customers: every guest who has stayed, across the group's resorts — stays, nights, spend, VIP and membership. */
export default function FoCustomers() {
  const c = useCustomers();
  const [q, setQ] = useState("");
  const k = q.trim().toLowerCase();
  const rows = (c.data ?? []).filter((x) => !k || x.name.toLowerCase().includes(k) || x.phone.includes(k) || x.members.toLowerCase().includes(k));
  return (
    <div className="subview">
      <Lede>{tr("Every guest who has booked with the group — how often they stay, how many nights and how much they spend.", "ແຂກທຸກຄົນທີ່ເຄີຍຈອງກັບກຸ່ມ — ມາພັກຈັກເທື່ອ, ຈັກຄືນ ແລະ ໃຊ້ຈ່າຍເທົ່າໃດ.")}</Lede>
      <Field label={tr("Search", "ຄົ້ນຫາ")} style={{ maxWidth: 360 }}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Name, phone or member no.", "ຊື່, ເບີໂທ ຫຼື ເລກສະມາຊິກ")} /></Field>
      <DataState loading={c.isLoading} error={c.error}>
        <Table head={[tr("Guest", "ແຂກ"), tr("Phone", "ເບີໂທ"), tr("Stays", "ຄັ້ງ"), tr("Nights", "ຄືນ"), tr("Spent", "ໃຊ້ຈ່າຍ"), tr("Last stay", "ພັກລ່າສຸດ"), tr("Resorts", "ຣີສອດ")]}>
          {rows.length === 0 && <EmptyRow cols={7}>{tr("No guests yet.", "ຍັງບໍ່ມີແຂກ.")}</EmptyRow>}
          {rows.map((x) => (
            <tr key={x.name + x.phone}>
              <td><b>{x.name}</b>{x.vip &&  <span className="tag-pending">VIP</span>}{x.members && <div className="hint">🎫 {x.members}</div>}</td>
              <td>{x.phone || "—"}</td>
              <td className="mono">{x.bookings}</td>
              <td className="mono">{x.nights}</td>
              <td className="mono">{lak(x.spent)}</td>
              <td>{x.last ? fmtDate(x.last) : "—"}</td>
              <td className="hint">{x.properties}</td>
            </tr>
          ))}
        </Table>
      </DataState>
    </div>
  );
}
