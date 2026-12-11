"use client";

import { useState } from "react";
import { DataState, Field, Lede, Tag, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { today } from "@/lib/format";
import { Tabs } from "@/features/finance/components";
import { useAddTodo, useDeleteTodo, useEditTodo, useTodos, type Todo } from "@/features/outlets/api";

type Kind = Todo["kind"];

/** v249 To-do list: teamwork for everyone on shift, by zone, or solo tasks for one person (solo ticks count towards Performance). */
export default function TodoPage() {
  const dlg = useDialogs();
  const [date, setDate] = useState(today());
  const [kind, setKind] = useState<Kind>("team");
  const list = useTodos(date);
  const add = useAddTodo();
  const edit = useEditTodo();
  const del = useDeleteTodo();
  const [title, setTitle] = useState("");
  const [zone, setZone] = useState("");
  const [who, setWho] = useState("");
  const [editing, setEditing] = useState<{ id: number; title: string } | null>(null);
  const zones = list.data?.zones ?? [];
  const staff = list.data?.staff ?? [];
  const z = zone || zones[0] || "";
  const w = who || staff[0]?.id || "";
  const tasks = (list.data?.tasks ?? []).filter((t) => t.kind === kind);
  const count = (k: Kind) => (list.data?.tasks ?? []).filter((t) => t.kind === k && !t.done).length;

  async function create() {
    const t = title.trim();
    if (!t) return;
    try {
      await add.mutateAsync({ title: t, kind, zone: kind === "zone" ? z : undefined, assigned_to: kind === "solo" ? w : undefined, date, property_id: list.data?.property_id });
      setTitle("");
    } catch (e) {
      dlg.error(tr("Could not add", "ເພີ່ມບໍ່ໄດ້"), e);
    }
  }
  async function run(p: Promise<unknown>) {
    try {
      await p;
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="subview">
      <Lede>{tr("Set and manage tasks for the team — teamwork for everyone on shift, by zone, or solo tasks for one person. The tasks show on the till's To-do tab; ticks on solo tasks count towards Performance.", "ຕັ້ງ ແລະ ຈັດການວຽກຂອງທີມ — ວຽກທີມສຳລັບທຸກຄົນໃນກະ, ຕາມໂຊນ ຫຼື ວຽກສ່ວນຕົວໃຫ້ຄົນດຽວ. ວຽກຈະສະແດງໃນແຖບລາຍການວຽກຂອງເຄື່ອງຂາຍ; ວຽກສ່ວນຕົວທີ່ເຮັດແລ້ວ ນັບເຂົ້າຜົນງານ.")}</Lede>
      <div className="land-row">
        <Field label={tr("Shift date", "ວັນທີກະ")}><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
      </div>
      <Tabs<Kind>
        value={kind}
        onChange={(k) => { setKind(k); setEditing(null); }}
        items={[
          ["team", <>{tr("Teamwork", "ວຽກທີມ")}{count("team") > 0 && <span className="tab-badge">{count("team")}</span>}</>],
          ["zone", <>{tr("Zone", "ໂຊນ")}{count("zone") > 0 && <span className="tab-badge">{count("zone")}</span>}</>],
          ["solo", <>{tr("Solo work", "ວຽກສ່ວນຕົວ")}{count("solo") > 0 && <span className="tab-badge">{count("solo")}</span>}</>],
        ]}
      />
      <DataState loading={list.isLoading} error={list.error}>
        <div className="card" style={{ maxWidth: 860 }}>
          {tasks.length === 0 && <p className="empty">{tr("No tasks yet for this day.", "ມື້ນີ້ຍັງບໍ່ມີວຽກ.")}</p>}
          {tasks.map((t) => (
            <div key={t.id} className={`todo-item${t.done ? " done" : ""}`}>
              <input type="checkbox" checked={t.done} onChange={(e) => run(edit.mutateAsync({ id: t.id, done: e.target.checked }))} />
              {editing?.id === t.id ? (
                <>
                  <input
                    className="table-input"
                    style={{ flex: 1 }}
                    autoFocus
                    value={editing.title}
                    onChange={(e) => setEditing({ id: t.id, title: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { run(edit.mutateAsync({ id: t.id, title: editing.title })); setEditing(null); }
                      if (e.key === "Escape") setEditing(null);
                    }}
                  />
                  <button type="button" className="mini-btn primary" onClick={() => { run(edit.mutateAsync({ id: t.id, title: editing.title })); setEditing(null); }}>{tr("Save", "ບັນທຶກ")}</button>
                </>
              ) : (
                <>
                  <span className="todo-title">{t.title}{t.done && t.done_by && <span className="hint"> · {tr("done by", "ເຮັດໂດຍ")} {t.done_by}</span>}</span>
                  {t.zone && <Tag kind="muted">{t.zone}</Tag>}
                  {t.assigned_name && <Tag kind="pending">{t.assigned_name}</Tag>}
                  <button type="button" className="mini-btn" onClick={() => setEditing({ id: t.id, title: t.title })}>{tr("Edit", "ແກ້ໄຂ")}</button>
                  <button type="button" className="mini-btn danger" onClick={() => run(del.mutateAsync(t.id))}>✕</button>
                </>
              )}
            </div>
          ))}
          <div className="land-row" style={{ marginTop: 12 }}>
            <Field label={tr("New task", "ວຽກໃໝ່")} grow={2}>
              <input value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} placeholder={tr("Add a new task…", "ເພີ່ມວຽກໃໝ່…")} />
            </Field>
            {kind === "zone" && (
              <Field label={tr("Zone", "ໂຊນ")}>
                {zones.length ? (
                  <select value={z} onChange={(e) => setZone(e.target.value)}>{zones.map((x) => <option key={x}>{x}</option>)}</select>
                ) : (
                  <input value={zone} onChange={(e) => setZone(e.target.value)} placeholder="Zone P" />
                )}
              </Field>
            )}
            {kind === "solo" && (
              <Field label={tr("Who", "ໃຜ")}>
                <select value={w} onChange={(e) => setWho(e.target.value)}>
                  {staff.length === 0 && <option value="">{tr("No till staff", "ບໍ່ມີພະນັກງານ")}</option>}
                  {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
            )}
            <button type="button" className="submit-btn" style={{ alignSelf: "flex-end" }} disabled={!title.trim() || add.isPending || (kind === "solo" && !w) || (kind === "zone" && !z)} onClick={create}>{tr("Add", "ເພີ່ມ")}</button>
          </div>
        </div>
      </DataState>
    </div>
  );
}
