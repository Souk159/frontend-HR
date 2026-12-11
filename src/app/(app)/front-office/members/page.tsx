"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate } from "@/lib/format";
import { useFoState, useSaveMember, type Member } from "@/features/frontoffice/api";

/** v249 fo-members: membership cards — a number, the policy and a discount a booking applies automatically. */
export default function FoMembers() {
  const s = useFoState();
  const [open, setOpen] = useState<Member | "new" | null>(null);
  const [q, setQ] = useState("");
  const k = q.trim().toLowerCase();
  const list = (s.data?.members ?? []).filter((m) => !k || m.no.toLowerCase().includes(k) || m.name.toLowerCase().includes(k) || m.phone.includes(k));
  const fo = !!s.data?.is_fo;
  return (
    <div className="subview">
      <Lede>{tr("Members get their discount on every booking made with their membership number.", "ສະມາຊິກໄດ້ສ່ວນຫຼຸດທຸກການຈອງ ທີ່ໃສ່ເລກສະມາຊິກ.")}</Lede>
      <div className="land-row" style={{ gap: 8, alignItems: "flex-end" }}>
        <Field label={tr("Search", "ຄົ້ນຫາ")} style={{ maxWidth: 360 }}><input value={q} onChange={(e) => setQ(e.target.value)} /></Field>
        {fo && <button type="button" className="mini-btn primary" onClick={() => setOpen("new")}>+ {tr("New member", "ສະມາຊິກໃໝ່")}</button>}
      </div>
      <DataState loading={s.isLoading} error={s.error}>
        <Table head={[tr("No.", "ເລກ"), tr("Name", "ຊື່"), tr("Contact", "ຕິດຕໍ່"), tr("Discount", "ສ່ວນຫຼຸດ"), tr("Policy", "ນະໂຍບາຍ"), tr("Joined", "ເຂົ້າຮ່ວມ")]}>
          {list.length === 0 && <EmptyRow cols={6}>{tr("No members yet.", "ຍັງບໍ່ມີສະມາຊິກ.")}</EmptyRow>}
          {list.map((m) => (
            <tr key={m.id} className={fo ? "row-click" : ""} onClick={() => fo && setOpen(m)}>
              <td className="mono">{m.no}</td>
              <td><b>{m.name}</b>{m.notes && <div className="hint">{m.notes}</div>}</td>
              <td>{m.phone}{m.email && <div className="hint">{m.email}</div>}</td>
              <td className="mono">{m.disc_pct}%</td>
              <td>{m.policy || "—"}</td>
              <td>{m.joined ? fmtDate(m.joined.slice(0, 10)) : "—"}</td>
            </tr>
          ))}
        </Table>
      </DataState>
      {open && <MemberModal m={open === "new" ? null : open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function MemberModal({ m, onClose }: { m: Member | null; onClose: () => void }) {
  const dlg = useDialogs();
  const save = useSaveMember();
  const [f, setF] = useState({ no: m?.no ?? "", name: m?.name ?? "", phone: m?.phone ?? "", email: m?.email ?? "", notes: m?.notes ?? "", policy: m?.policy ?? "", disc: String(m?.disc_pct ?? 0) });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  async function submit() {
    try {
      await save.mutateAsync(m ? { id: m.id, policy: f.policy, disc_pct: Number(f.disc) || 0 } : { no: f.no, name: f.name, phone: f.phone, email: f.email, notes: f.notes, policy: f.policy, disc_pct: Number(f.disc) || 0 });
      dlg.success(tr("Member saved", "ບັນທຶກສະມາຊິກແລ້ວ"), f.name);
      onClose();
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <Modal open onClose={onClose} title={m ? `${m.no} · ${m.name}` : tr("New member", "ສະມາຊິກໃໝ່")}>
      <div className="fo-form">
        {!m && (
          <>
            <Field label={tr("Membership no.", "ເລກສະມາຊິກ")}><input value={f.no} onChange={set("no")} /></Field>
            <Field label={tr("Name", "ຊື່")}><input value={f.name} onChange={set("name")} /></Field>
            <Field label={tr("Phone", "ເບີໂທ")}><input value={f.phone} onChange={set("phone")} /></Field>
            <Field label={tr("Email", "ອີເມວ")}><input value={f.email} onChange={set("email")} /></Field>
            <Field label={tr("Notes", "ໝາຍເຫດ")}><input value={f.notes} onChange={set("notes")} /></Field>
          </>
        )}
        <Field label={tr("Policy", "ນະໂຍບາຍ")}><input value={f.policy} onChange={set("policy")} placeholder={tr("e.g. Gold — late checkout", "ເຊັ່ນ Gold — ອອກຊ້າໄດ້")} /></Field>
        <Field label={tr("Discount %", "ສ່ວນຫຼຸດ %")}><input type="number" min={0} max={100} value={f.disc} onChange={set("disc")} /></Field>
      </div>
      <div className="fo-actions" style={{ justifyContent: "flex-end", marginTop: 10 }}>
        <button type="button" className="mini-btn primary" disabled={save.isPending || (!m && (!f.no.trim() || !f.name.trim()))} onClick={submit}>{tr("Save", "ບັນທຶກ")}</button>
      </div>
    </Modal>
  );
}
