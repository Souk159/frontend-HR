"use client";

import { useState } from "react";
import { DataState, Lede } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useAddTodo, useDeleteTodo, useTodos, useToggleTodo, type Todo } from "@/features/inventory/api";

/** v249 To-do list: the team's daily jobs and my own. */
export default function TodoPage() {
  const list = useTodos();
  const add = useAddTodo();
  const [text, setText] = useState("");
  const [team, setTeam] = useState(true);
  const all = list.data ?? [];
  return (
    <div className="subview">
      <Lede>{tr("The team's daily jobs (everyone in Inventory sees them) and your own. Done jobs stay for a week.", "ວຽກປະຈຳວັນຂອງທີມ (ທຸກຄົນໃນສາງເຫັນ) ແລະ ວຽກຂອງເຈົ້າເອງ. ວຽກທີ່ເຮັດແລ້ວ ຢູ່ໄດ້ 1 ອາທິດ.")}</Lede>
      <div className="land-row" style={{ alignItems: "center" }}>
        <input style={{ flex: 3 }} value={text} onChange={(e) => setText(e.target.value)} placeholder={tr("New job…", "ວຽກໃໝ່…")} onKeyDown={(e) => { if (e.key === "Enter" && text.trim()) { add.mutate({ text, team }); setText(""); } }} />
        <select style={{ flex: 1 }} value={team ? "team" : "me"} onChange={(e) => setTeam(e.target.value === "team")}>
          <option value="team">{tr("For the team", "ສຳລັບທີມ")}</option>
          <option value="me">{tr("Just me", "ຂອງຂ້ອຍ")}</option>
        </select>
        <button type="button" className="submit-btn" disabled={!text.trim() || add.isPending} onClick={() => { add.mutate({ text, team }); setText(""); }}>+ {tr("Add", "ເພີ່ມ")}</button>
      </div>
      <DataState loading={list.isLoading} error={list.error}>
        <div className="dash-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <TodoCard title={tr("Team", "ທີມ")} rows={all.filter((t) => t.team)} />
          <TodoCard title={tr("Mine", "ຂອງຂ້ອຍ")} rows={all.filter((t) => !t.team)} />
        </div>
      </DataState>
    </div>
  );
}

function TodoCard({ title, rows }: { title: string; rows: Todo[] }) {
  const toggle = useToggleTodo();
  const del = useDeleteTodo();
  return (
    <div className="card">
      <h3 className="dash-h">{title} <span>{rows.filter((t) => !t.done).length} / {rows.length}</span></h3>
      {rows.length === 0 && <p className="empty">{tr("Nothing here.", "ບໍ່ມີ.")}</p>}
      <div className="fin-ticks">
        {rows.map((t) => (
          <label key={t.id} style={t.done ? { opacity: 0.55 } : undefined}>
            <input type="checkbox" checked={t.done} onChange={(e) => toggle.mutate({ id: t.id, done: e.target.checked })} />
            <span style={t.done ? { textDecoration: "line-through" } : undefined}>{t.text}<span className="hint">{t.done ? tr(`done by ${t.done_by}`, `ເຮັດແລ້ວ ໂດຍ ${t.done_by}`) : t.by}</span></span>
            <button type="button" className="mini-btn flag" onClick={(e) => { e.preventDefault(); del.mutate(t.id); }}>✕</button>
          </label>
        ))}
      </div>
    </div>
  );
}
