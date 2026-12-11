"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak } from "@/lib/format";
import { useFoState, useSaveCompany, type Company } from "@/features/frontoffice/api";

/** v249 fo-companies: companies that book rooms and are billed on credit terms. */
export default function FoCompanies() {
  const s = useFoState();
  const [open, setOpen] = useState<Company | "new" | null>(null);
  const fo = !!s.data?.is_fo;
  const list = s.data?.companies ?? [];
  return (
    <div className="subview">
      <Lede>{tr("Companies that book rooms for their staff or guests. A folio can be billed to a company; Accounting collects it on the company's terms.", "ບໍລິສັດທີ່ຈອງຫ້ອງໃຫ້ພະນັກງານ ຫຼື ແຂກ. ບັນຊີແຂກ ອອກບິນໃຫ້ບໍລິສັດໄດ້; ບັນຊີເກັບເງິນຕາມເງື່ອນໄຂຂອງບໍລິສັດ.")}</Lede>
      {fo && <button type="button" className="mini-btn primary" style={{ marginBottom: 10 }} onClick={() => setOpen("new")}>+ {tr("New company", "ບໍລິສັດໃໝ່")}</button>}
      <DataState loading={s.isLoading} error={s.error}>
        <Table head={[tr("Company", "ບໍລິສັດ"), tr("Contact", "ຜູ້ຕິດຕໍ່"), tr("Address", "ທີ່ຢູ່"), tr("Terms", "ເງື່ອນໄຂ"), tr("Billed", "ອອກບິນແລ້ວ")]}>
          {list.length === 0 && <EmptyRow cols={5}>{tr("No companies yet.", "ຍັງບໍ່ມີບໍລິສັດ.")}</EmptyRow>}
          {list.map((c) => (
            <tr key={c.id} className={fo ? "row-click" : ""} onClick={() => fo && setOpen(c)}>
              <td><b>{c.name}</b></td>
              <td>{c.contact}{c.phone && <div className="hint">{c.phone}</div>}</td>
              <td>{c.address || "—"}</td>
              <td>{c.terms_days} {tr("days", "ມື້")}</td>
              <td className="mono">{lak(c.billed)}</td>
            </tr>
          ))}
        </Table>
      </DataState>
      {open && <CompanyModal c={open === "new" ? null : open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function CompanyModal({ c, onClose }: { c: Company | null; onClose: () => void }) {
  const dlg = useDialogs();
  const save = useSaveCompany();
  const [f, setF] = useState({ name: c?.name ?? "", contact: c?.contact ?? "", phone: c?.phone ?? "", address: c?.address ?? "", terms: String(c?.terms_days ?? 30) });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  async function submit() {
    try {
      await save.mutateAsync({ id: c?.id, name: f.name.trim(), contact: f.contact, phone: f.phone, address: f.address, terms_days: Number(f.terms) || 0 });
      dlg.success(tr("Company saved", "ບັນທຶກບໍລິສັດແລ້ວ"), f.name);
      onClose();
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <Modal open onClose={onClose} title={c ? c.name : tr("New company", "ບໍລິສັດໃໝ່")}>
      <div className="fo-form">
        <Field label={tr("Name", "ຊື່")}><input value={f.name} onChange={set("name")} /></Field>
        <Field label={tr("Contact person", "ຜູ້ຕິດຕໍ່")}><input value={f.contact} onChange={set("contact")} /></Field>
        <Field label={tr("Phone", "ເບີໂທ")}><input value={f.phone} onChange={set("phone")} /></Field>
        <Field label={tr("Address", "ທີ່ຢູ່")}><input value={f.address} onChange={set("address")} /></Field>
        <Field label={tr("Credit terms (days)", "ເງື່ອນໄຂສິນເຊື່ອ (ມື້)")}><input type="number" min={0} value={f.terms} onChange={set("terms")} /></Field>
      </div>
      <div className="fo-actions" style={{ justifyContent: "flex-end", marginTop: 10 }}>
        <button type="button" className="mini-btn primary" disabled={save.isPending || !f.name.trim()} onClick={submit}>{tr("Save", "ບັນທຶກ")}</button>
      </div>
    </Modal>
  );
}
