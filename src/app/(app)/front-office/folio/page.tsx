"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { DataState, Field, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { nightsOf, useAddCharge, useFoState, useFolio, usePay, useRemoveCharge, useResAction, type FoState, type Reservation } from "@/features/frontoffice/api";
import { ResTag, payLabel } from "@/features/frontoffice/ui";

export default function FoFolioPage() {
  return (
    <Suspense>
      <FoFolio />
    </Suspense>
  );
}

/** v249 fo-folio: the itemized bill for a stay — room nights, breakfast, extra charges (POS room charges land here). Settle before check-out. */
function FoFolio() {
  const sp = useSearchParams();
  const s = useFoState();
  const [pick, setPick] = useState(sp.get("res") ?? "");
  const st = s.data;
  const list = (st?.reservations ?? []).filter((r) => r.status !== "cancelled").sort((a, b) => (a.status === "checked_in" ? -1 : 0) - (b.status === "checked_in" ? -1 : 0) || b.check_in.localeCompare(a.check_in));
  const res = list.find((r) => r.id === pick) ?? list.find((r) => r.status === "checked_in") ?? list[0] ?? null;
  return (
    <div className="subview">
      <Lede>{tr("The itemized bill for a guest's stay — room nights, breakfast and any extra charges (POS room charges land here automatically). Settle it here before check-out.", "ບິນລະອຽດຂອງການພັກ — ຄ່າຫ້ອງ, ອາຫານເຊົ້າ ແລະ ຄ່າອື່ນ (ຄ່າໃຊ້ຈ່າຍ POS ທີ່ລົງຫ້ອງ ເຂົ້າມາເອງ). ຊຳລະທີ່ນີ້ກ່ອນເຊັກເອົາ.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        {st && (
          <>
            <Field label={tr("Booking", "ການຈອງ")} style={{ maxWidth: 520 }}>
              <select value={res?.id ?? ""} onChange={(e) => setPick(e.target.value)}>
                {list.length === 0 && <option value="">{tr("No bookings yet", "ຍັງບໍ່ມີການຈອງ")}</option>}
                {list.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.room_no || "—"} · {r.guest} · {r.res_no} · {fmtDate(r.check_in)}{r.status === "checked_in" ? ` · ${tr("in house", "ພັກຢູ່")}` : ""}
                  </option>
                ))}
              </select>
            </Field>
            {res && <FolioView key={res.id} st={st} res={res} />}
          </>
        )}
      </DataState>
    </div>
  );
}

function FolioView({ st, res }: { st: FoState; res: Reservation }) {
  const dlg = useDialogs();
  const f = useFolio(res.id);
  const add = useAddCharge();
  const rm = useRemoveCharge();
  const pay = usePay();
  const act = useResAction();
  const [desc, setDesc] = useState("");
  const [amt, setAmt] = useState("");
  const [method, setMethod] = useState("cash");
  const [company, setCompany] = useState(res.company_id ?? "");
  const [ref, setRef] = useState("");
  const nights = nightsOf(res.check_in, res.check_out);
  const roomAmt = Math.round(nights * res.rate * (1 - res.disc_pct / 100));
  const bfAmt = res.breakfast ? nights * res.breakfast_rate : 0;
  const left = Math.round(res.total - res.paid);
  const live = res.status === "confirmed" || res.status === "checked_in";
  const noPay = (f.data?.payments ?? []).length === 0;

  async function addCharge() {
    try {
      await add.mutateAsync({ id: res.id, description: desc.trim(), amount: Number(amt) });
      setDesc("");
      setAmt("");
    } catch (e) {
      dlg.error(tr("Could not add the charge", "ເພີ່ມຄ່າໃຊ້ຈ່າຍບໍ່ສຳເລັດ"), e);
    }
  }
  async function settle() {
    if (!window.confirm(tr(`Take ${lak(left)} by ${payLabel(method)}?`, `ຮັບ ${lak(left)} ດ້ວຍ ${payLabel(method)}?`))) return;
    try {
      await pay.mutateAsync({ id: res.id, method, company_id: method === "company" ? company || null : null, reference: ref });
      dlg.success(tr("Folio settled", "ຊຳລະບັນຊີແລ້ວ"), `${res.guest} · ${lak(left)}`);
    } catch (e) {
      dlg.error(tr("Could not take the payment", "ຮັບເງິນບໍ່ສຳເລັດ"), e);
    }
  }
  async function checkout() {
    if (!window.confirm(tr("Check the guest out now?", "ເຊັກເອົາແຂກດຽວນີ້?"))) return;
    try {
      await act.mutateAsync({ id: res.id, action: "checkout" });
      dlg.success(tr("Checked out — room is now Dirty", "ເຊັກເອົາແລ້ວ — ຫ້ອງເປັນ ຕ້ອງທຳຄວາມສະອາດ"), `${res.guest} · ${res.room_no}`);
    } catch (e) {
      dlg.error(tr("Could not check out", "ເຊັກເອົາບໍ່ໄດ້"), e);
    }
  }
  function print() {
    const w = window.open("", "_blank", "width=820,height=1000");
    if (!w) return;
    const esc = (x: string) => x.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch] as string);
    const rows = [
      [`${tr("Room", "ຫ້ອງ")} ${res.room_no} · ${nights} × ${lak(res.rate)}${res.disc_pct ? ` −${res.disc_pct}%` : ""}`, roomAmt],
      ...(bfAmt ? [[`${tr("Breakfast", "ອາຫານເຊົ້າ")} · ${nights} × ${lak(res.breakfast_rate)}`, bfAmt]] : []),
      ...(f.data?.items ?? []).map((i) => [i.description, i.amount]),
    ] as [string, number][];
    const doc = st.doc ?? {};
    const accent = /^#[0-9a-f]{6}$/i.test(doc.accent || "") ? doc.accent : "#1b3a34";
    const img = (src: string | undefined, h: number) => (/^data:image\//.test(src || "") ? `<img src="${src}" style="max-height:${h}px">` : "");
    const kind = left > 0 ? tr("Invoice", "ໃບແຈ້ງໜີ້ / Invoice") : tr("Receipt", "ໃບຮັບເງິນ / Receipt");
    const pays = (f.data?.payments ?? []).map((p) => `<tr><td>${tr("Paid", "ຈ່າຍ")} — ${esc(payLabel(p.method))}</td><td class="n">− ${lak(p.amount)}</td></tr>`).join("");
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(res.res_no)}</title><style>*{box-sizing:border-box}body{font-family:"Noto Sans Lao","Leelawadee UI",sans-serif;color:#000;margin:0;padding:28px 34px;font-size:13px}h1{color:${accent};font-size:22px;margin:4px 0}h2{color:${accent};font-size:16px;margin:14px 0 6px}table{width:100%;border-collapse:collapse}th{background:${accent};color:#fff;text-align:left;padding:6px 8px}td{padding:6px 8px;border-bottom:1px solid #ddd}td.n,th.n{text-align:right}tfoot td{font-weight:700;border-top:2px solid ${accent}}.meta{color:#555;margin:2px 0}</style></head><body>
      ${img(doc.logo, 70)}<h1>${esc(doc.line1 || st.property.name)}</h1>${doc.line2 ? `<p class="meta">${esc(doc.line2)}</p>` : ""}
      <h2>${kind} ${esc(res.res_no)}</h2>
      <p>${esc(res.guest)} · ${tr("Room", "ຫ້ອງ")} ${esc(res.room_no)} · ${fmtDate(res.check_in)} → ${fmtDate(res.check_out)}${res.company ? " · " + esc(res.company) : ""}</p>
      <table><thead><tr><th>${tr("Item", "ລາຍການ")}</th><th class="n">${tr("Amount", "ຈຳນວນເງິນ")}</th></tr></thead><tbody>${rows.map(([d, a]) => `<tr><td>${esc(d)}</td><td class="n">${lak(a)}</td></tr>`).join("")}${pays}</tbody>
      <tfoot><tr><td>${tr("Total", "ລວມ")}</td><td class="n">${lak(res.total)}</td></tr><tr><td>${tr("Balance", "ຍັງເຫຼືອ")}</td><td class="n">${lak(Math.max(0, left))}</td></tr></tfoot></table>
      ${doc.footer_img ? `<div style="margin-top:20px">${img(doc.footer_img, 90)}</div>` : `<p style="margin-top:24px;color:#555;white-space:pre-line">${esc(doc.footer || "ຂອບໃຈທີ່ມາພັກກັບພວກເຮົາ — Thank you for staying with us")}</p>`}
      <p class="meta" style="margin-top:10px">${esc(st.me)} · ${new Date().toLocaleString("en-GB", { timeZone: "Asia/Vientiane" })}</p></body></html>`);
    w.document.close();
    w.focus();
    w.print();
  }

  return (
    <div className="dash-grid">
      <div className="card">
        <h3 className="dash-h">
          {res.guest} <span>{res.res_no} · {tr("room", "ຫ້ອງ")} {res.room_no || "—"}</span> <ResTag status={res.status} />
        </h3>
        <DataState loading={f.isLoading} error={f.error}>
          <Table head={[tr("Item", "ລາຍການ"), tr("Amount", "ຈຳນວນ"), ""]}>
            <tr><td>{tr("Room", "ຫ້ອງ")} · {nights} × {lak(res.rate)}{res.disc_pct ? ` · −${res.disc_pct}%` : ""}</td><td className="mono">{lak(roomAmt)}</td><td /></tr>
            {bfAmt > 0 && <tr><td>{tr("Breakfast", "ອາຫານເຊົ້າ")} · {nights} × {lak(res.breakfast_rate)}</td><td className="mono">{lak(bfAmt)}</td><td /></tr>}
            {f.data?.items.map((i) => (
              <tr key={i.id}>
                <td>{i.description}<div className="hint">{i.source === "pos" ? "POS" : i.by} · {fmtDate(i.at.slice(0, 10))}</div></td>
                <td className="mono">{lak(i.amount)}</td>
                <td style={{ textAlign: "right" }}>
                  {i.source === "manual" && live && noPay && (
                    <button type="button" className="mini-btn danger" disabled={rm.isPending} onClick={() => rm.mutate(i.id, { onError: (e) => dlg.error(tr("Could not remove", "ລຶບບໍ່ໄດ້"), e) })}>✕</button>
                  )}
                </td>
              </tr>
            ))}
            <tr className="row-total"><td>{tr("Total", "ລວມ")}</td><td className="mono">{lak(res.total)}</td><td /></tr>
            {f.data?.payments.map((p) => (
              <tr key={p.id}><td>{tr("Paid", "ຈ່າຍ")} · {payLabel(p.method)}{p.company ? ` · ${p.company}` : ""}{p.reference ? ` · ${p.reference}` : ""}<div className="hint">{p.by} · {fmtDate(p.at.slice(0, 10))}</div></td><td className="mono c-moss">−{lak(p.amount)}</td><td /></tr>
            ))}
            <tr className="row-total"><td>{tr("Balance", "ຍັງຄ້າງ")}</td><td className={`mono ${left > 0 ? "c-clay" : "c-moss"}`}>{lak(Math.max(0, left))}</td><td /></tr>
          </Table>
        </DataState>
        <div className="fo-actions" style={{ justifyContent: "flex-end", marginTop: 10 }}>
          <button type="button" className="mini-btn" onClick={print}>{tr("🖨 Print invoice", "🖨 ພິມໃບແຈ້ງໜີ້")}</button>
          {res.status === "checked_in" && left <= 0 && (
            <button type="button" className="mini-btn primary" onClick={checkout} disabled={act.isPending}>{tr("Check out", "ເຊັກເອົາ")}</button>
          )}
        </div>
      </div>
      <div className="dash-side">
        {live && (
          <div className="card">
            <h3 className="dash-h">{tr("Add a charge", "ເພີ່ມຄ່າໃຊ້ຈ່າຍ")}</h3>
            <Field label={tr("Charge", "ລາຍການ")}><input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={tr("e.g. Laundry", "ເຊັ່ນ ຊັກລີດ")} /></Field>
            <Field label={tr("Amount (₭)", "ຈຳນວນ (₭)")}><input type="number" min={0} value={amt} onChange={(e) => setAmt(e.target.value)} /></Field>
            <button type="button" className="mini-btn primary" disabled={add.isPending || !desc.trim() || !(Number(amt) > 0)} onClick={addCharge}>+ {tr("Add", "ເພີ່ມ")}</button>
          </div>
        )}
        {left > 0 && res.status !== "cancelled" && (
          <div className="card">
            <h3 className="dash-h">{tr("Settle", "ຊຳລະ")} <span className="mono">{lak(left)}</span></h3>
            <Field label={tr("Paid by", "ຈ່າຍດ້ວຍ")}>
              <select value={method} onChange={(e) => setMethod(e.target.value)}>
                {["cash", "card", "qr", "transfer", "company"].map((m) => <option key={m} value={m}>{payLabel(m)}</option>)}
              </select>
            </Field>
            {method === "company" && (
              <Field label={tr("Company", "ບໍລິສັດ")}>
                <select value={company} onChange={(e) => setCompany(e.target.value)}>
                  <option value="">—</option>
                  {st.companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
            )}
            <Field label={tr("Reference", "ເລກອ້າງອີງ")}><input value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
            <button type="button" className="mini-btn primary" disabled={pay.isPending || (method === "company" && !company)} onClick={settle}>{tr("✓ Take payment", "✓ ຮັບເງິນ")}</button>
          </div>
        )}
      </div>
    </div>
  );
}
