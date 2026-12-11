"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, today } from "@/lib/format";
import { useCoupons, useCreateCoupon, useUpdateCoupon, type Coupon } from "@/features/executive/api";
import { PropSelect } from "@/features/executive/ui";
import { useWorkspaces } from "@/components/shell/WorkspaceShell";

const statusTag = (s: Coupon["status"]) =>
  ({
    active: <span className="tag-ok">{tr("Active", "ໃຊ້ໄດ້")}</span>,
    scheduled: <span className="tag-pending">{tr("Scheduled", "ລໍຖ້າເລີ່ມ")}</span>,
    expired: <span className="tag-muted">{tr("Expired", "ໝົດອາຍຸ")}</span>,
    off: <span className="tag-low">{tr("Turned off", "ປິດແລ້ວ")}</span>,
  })[s];

/** v249 Coupons: discount codes the tills accept — percentage, dates, how many uses. */
export default function ExecCoupons() {
  const c = useCoupons();
  const [edit, setEdit] = useState<Coupon | "new" | null>(null);
  const rows = c.data ?? [];
  return (
    <div className="subview">
      <Lede>{tr("Codes the cashier types at the till for a discount. Each has a start and end date and a number of uses.", "ລະຫັດທີ່ແຄັດເຊຍພິມຢູ່ເຄື່ອງຂາຍເພື່ອຮັບສ່ວນຫຼຸດ. ແຕ່ລະອັນມີວັນເລີ່ມ, ວັນໝົດ ແລະ ຈຳນວນຄັ້ງທີ່ໃຊ້ໄດ້.")}</Lede>
      <div className="modal-actions" style={{ justifyContent: "flex-start", marginTop: 0 }}>
        <button type="button" className="submit-btn" style={{ width: "auto", padding: "10px 22px" }} onClick={() => setEdit("new")}>+ {tr("New coupon", "ຄູປອງໃໝ່")}</button>
      </div>
      <DataState loading={c.isLoading} error={c.error}>
        <Table head={[tr("Code", "ລະຫັດ"), tr("Discount", "ສ່ວນຫຼຸດ"), tr("Valid", "ໃຊ້ໄດ້"), tr("Used", "ໃຊ້ແລ້ວ"), tr("Property", "ຣີສອດ"), tr("Comment", "ໝາຍເຫດ"), tr("Status", "ສະຖານະ"), ""]}>
          {rows.length === 0 && <EmptyRow cols={8}>{tr("No coupon yet.", "ຍັງບໍ່ມີຄູປອງ.")}</EmptyRow>}
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="mono"><b>{r.code}</b></td>
              <td className="mono">{r.pct}%</td>
              <td style={{ whiteSpace: "nowrap" }}>{fmtDate(r.start)} – {fmtDate(r.expiry)}</td>
              <td className="mono">{r.used} / {r.qty || "∞"}</td>
              <td>{r.property || tr("All", "ທັງໝົດ")}</td>
              <td className="c-soft">{r.comment || "—"}</td>
              <td>{statusTag(r.status)}</td>
              <td style={{ textAlign: "right" }}>{r.editable && <button type="button" className="mini-btn" onClick={() => setEdit(r)}>{tr("Edit", "ແກ້ໄຂ")}</button>}</td>
            </tr>
          ))}
        </Table>
      </DataState>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit === "new" ? tr("New coupon", "ຄູປອງໃໝ່") : tr("Edit coupon", "ແກ້ໄຂຄູປອງ")}>
        {edit && <CouponForm c={edit === "new" ? null : edit} onDone={() => setEdit(null)} />}
      </Modal>
    </div>
  );
}

function CouponForm({ c, onDone }: { c: Coupon | null; onDone: () => void }) {
  const dlg = useDialogs();
  const gm = useWorkspaces().data?.role === "gm";
  const create = useCreateCoupon();
  const update = useUpdateCoupon();
  const [code, setCode] = useState(c?.code ?? "");
  const [pct, setPct] = useState(String(c?.pct ?? 10));
  const [start, setStart] = useState(c?.start ?? today());
  const [expiry, setExpiry] = useState(c?.expiry ?? today());
  const [qty, setQty] = useState(String(c?.qty ?? 100));
  const [comment, setComment] = useState(c?.comment ?? "");
  const [prop, setProp] = useState(c?.property_id ?? "");
  const [active, setActive] = useState(c?.active ?? true);
  const ok = /^[A-Z0-9_-]{2,30}$/.test(code) && Number(pct) > 0 && Number(pct) <= 100 && Number(qty) >= 0 && expiry >= start;
  async function save() {
    const body = { pct: Number(pct), start, expiry, qty: Number(qty), comment: comment.trim(), property_id: prop || null, active };
    try {
      if (c) await update.mutateAsync({ id: c.id, ...body });
      else await create.mutateAsync({ code, ...body });
      onDone();
      dlg.success(tr("Coupon saved", "ບັນທຶກຄູປອງແລ້ວ"), code);
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <div className="land-row">
        <Field label={tr("Code", "ລະຫັດ")} hint={tr("Capital letters, digits, - or _", "ຕົວພິມໃຫຍ່, ຕົວເລກ, - ຫຼື _")}>
          <input value={code} disabled={!!c} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="NEWYEAR26" autoFocus={!c} />
        </Field>
        <Field label={tr("Discount %", "ສ່ວນຫຼຸດ %")}>
          <input type="number" min={1} max={100} value={pct} onChange={(e) => setPct(e.target.value)} />
        </Field>
        <Field label={tr("Number of uses", "ຈຳນວນຄັ້ງ")} hint={tr("0 = no limit", "0 = ບໍ່ຈຳກັດ")}>
          <input type="number" min={0} value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
      </div>
      <div className="land-row">
        <Field label={tr("Starts", "ເລີ່ມ")}><input type="date" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} /></Field>
        <Field label={tr("Ends", "ໝົດ")}><input type="date" value={expiry} onChange={(e) => e.target.value && setExpiry(e.target.value)} /></Field>
        {!c && !gm && <Field label={tr("Property", "ຣີສອດ")}><PropSelect value={prop} onChange={setProp} allLabel={tr("All properties", "ທຸກຣີສອດ")} /></Field>}
      </div>
      <Field label={tr("Comment", "ໝາຍເຫດ")}>
        <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder={tr("e.g. New Year promotion", "ເຊັ່ນ ໂປຣໂມຊັນປີໃໝ່")} />
      </Field>
      {c && (
        <label className="check-row"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> {tr("Coupon is on", "ເປີດໃຊ້ຄູປອງ")}</label>
      )}
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
        <button type="button" className="submit-btn" disabled={!ok || create.isPending || update.isPending} onClick={save}>{tr("Save", "ບັນທຶກ")}</button>
      </div>
    </div>
  );
}
