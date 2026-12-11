"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate } from "@/lib/format";
import { useAddBank, useFinOutlets, useFinSettings, useRemoveBank, useSaveFx, useSaveTax, type FinOutlet, type FinSettings } from "@/features/finance/api";
import { Tabs } from "@/features/finance/components";

type Tab = "tax" | "bank" | "fx";

/** v249 Bank, tax & prices: the defaults the tills use. */
export default function SettingsPage() {
  const s = useFinSettings();
  const outlets = useFinOutlets();
  const [tab, setTab] = useState<Tab>("tax");
  return (
    <div className="subview">
      <Lede>{tr("Defaults the tills use: VAT and service charge per resort and outlet, the bank accounts for card / QR payments, and exchange rates for foreign cash.", "ຄ່າເລີ່ມຕົ້ນທີ່ເຄື່ອງຂາຍໃຊ້: VAT ແລະ ຄ່າບໍລິການ ຕາມຣີສອດ ແລະ ຈຸດຂາຍ, ບັນຊີທະນາຄານ ສຳລັບບັດ / QR, ແລະ ອັດຕາແລກປ່ຽນ.")}</Lede>
      <Tabs<Tab> value={tab} onChange={setTab} items={[["tax", tr("VAT & service charge", "VAT ແລະ ຄ່າບໍລິການ")], ["bank", tr("Bank accounts", "ບັນຊີທະນາຄານ")], ["fx", tr("Foreign currency", "ເງິນຕາຕ່າງປະເທດ")]]} />
      <DataState loading={s.isLoading || outlets.isLoading} error={s.error || outlets.error}>
        {s.data && tab === "tax" && <Tax key={JSON.stringify(s.data.properties) + JSON.stringify(outlets.data)} s={s.data} outlets={outlets.data ?? []} />}
        {s.data && tab === "bank" && <Banks s={s.data} />}
        {s.data && tab === "fx" && <Fx key={JSON.stringify(s.data.fx)} s={s.data} />}
      </DataState>
    </div>
  );
}

function Tax({ s, outlets }: { s: FinSettings; outlets: FinOutlet[] }) {
  const dlg = useDialogs();
  const save = useSaveTax();
  const [props, setProps] = useState(s.properties.map((p) => ({ ...p })));
  const [outs, setOuts] = useState(outlets.map((o) => ({ id: o.id, vat_pct: o.vat_pct, sc_pct: o.sc_pct })));
  const prop = (id: string) => props.find((p) => p.id === id);
  const setOut = (id: string, k: "vat_pct" | "sc_pct", v: number | null) => setOuts(outs.map((o) => (o.id === id ? { ...o, [k]: v } : o)));

  async function submit() {
    try {
      const res = await save.mutateAsync({ properties: props.map((p) => ({ id: p.id, vat_pct: p.vat_pct, sc_pct: p.sc_pct })), outlets: outs });
      dlg.success(tr("Saved", "ບັນທຶກແລ້ວ"), tr(`${res.changed} change(s) — the tills use them from their next sync.`, `${res.changed} ການປ່ຽນແປງ — ເຄື່ອງຂາຍໃຊ້ທັນທີ ຫຼັງ sync ຄັ້ງຕໍ່ໄປ.`));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }

  return (
    <>
      <div className="card">
        <h3 className="dash-h">{tr("Resort defaults", "ຄ່າເລີ່ມຕົ້ນຂອງຣີສອດ")}</h3>
        <Table head={[tr("Resort", "ຣີສອດ"), "VAT %", tr("Service charge %", "ຄ່າບໍລິການ %")]}>
          {props.map((p) => (
            <tr key={p.id}>
              <td><b>{p.name}</b></td>
              <td><input type="number" min={0} max={50} className="fin-num" value={p.vat_pct} onChange={(e) => setProps(props.map((x) => (x.id === p.id ? { ...x, vat_pct: Number(e.target.value) } : x)))} /></td>
              <td><input type="number" min={0} max={50} className="fin-num" value={p.sc_pct} onChange={(e) => setProps(props.map((x) => (x.id === p.id ? { ...x, sc_pct: Number(e.target.value) } : x)))} /></td>
            </tr>
          ))}
        </Table>
      </div>
      <div className="card">
        <h3 className="dash-h">{tr("Outlets", "ຈຸດຂາຍ")}</h3>
        <p className="hint" style={{ marginTop: 0 }}>{tr("An outlet follows its resort unless it has its own setting (e.g. a souvenir shop with no service charge).", "ຈຸດຂາຍໃຊ້ຕາມຣີສອດ ເວັ້ນເສຍແຕ່ຕັ້ງຂອງຕົນເອງ (ເຊັ່ນ ຮ້ານຂາຍຂອງທີ່ລະນຶກ ບໍ່ມີຄ່າບໍລິການ).")}</p>
        <Table head={[tr("Outlet", "ຈຸດຂາຍ"), tr("Resort", "ຣີສອດ"), "VAT %", tr("Service charge %", "ຄ່າບໍລິການ %")]}>
          {outlets.length === 0 && <EmptyRow cols={4}>{tr("No outlets.", "ບໍ່ມີຈຸດຂາຍ.")}</EmptyRow>}
          {outlets.map((o) => {
            const cur = outs.find((x) => x.id === o.id)!;
            const base = prop(o.property_id);
            const cell = (k: "vat_pct" | "sc_pct") => (
              <td>
                <label className="fin-own">
                  <input type="checkbox" checked={cur[k] != null} onChange={(e) => setOut(o.id, k, e.target.checked ? (base?.[k] ?? 0) : null)} />
                  {cur[k] != null ? (
                    <input type="number" min={0} max={50} className="fin-num" value={cur[k] ?? 0} onChange={(e) => setOut(o.id, k, Number(e.target.value))} />
                  ) : (
                    <span className="c-soft">{tr(`resort (${base?.[k] ?? "—"}%)`, `ຕາມຣີສອດ (${base?.[k] ?? "—"}%)`)}</span>
                  )}
                </label>
              </td>
            );
            return (
              <tr key={o.id}>
                <td><b>{o.name}</b></td>
                <td>{o.property}</td>
                {cell("vat_pct")}
                {cell("sc_pct")}
              </tr>
            );
          })}
        </Table>
      </div>
      <div className="modal-actions">
        <button type="button" className="submit-btn" disabled={save.isPending} onClick={submit}>{tr("Save VAT & service charge", "ບັນທຶກ VAT ແລະ ຄ່າບໍລິການ")}</button>
      </div>
    </>
  );
}

const accountUse = (u: string) => ({ card: tr("Card payments", "ຈ່າຍດ້ວຍບັດ"), qr: tr("QR / Mobile", "QR / ມືຖື"), both: tr("Card and QR", "ບັດ ແລະ QR") })[u] ?? u;

function Banks({ s }: { s: FinSettings }) {
  const dlg = useDialogs();
  const add = useAddBank();
  const remove = useRemoveBank();
  const [v, setV] = useState({ bank: "", account_name: "", account_number: "", use_for: "qr" });
  async function submit() {
    try {
      await add.mutateAsync(v);
      setV({ bank: "", account_name: v.account_name, account_number: "", use_for: "qr" });
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="dash-grid">
      <div className="card">
        <p className="hint" style={{ marginTop: 0 }}>{tr("Which account receives card payments, and whose QR code shows for QR / Mobile.", "ບັນຊີໃດຮັບເງິນຈາກບັດ ແລະ QR ຂອງບັນຊີໃດສະແດງສຳລັບ QR / ມືຖື.")}</p>
        <Table head={[tr("Bank", "ທະນາຄານ"), tr("Account name", "ຊື່ບັນຊີ"), tr("Account no.", "ເລກບັນຊີ"), tr("Used for", "ໃຊ້ສຳລັບ"), ""]}>
          {s.banks.length === 0 && <EmptyRow cols={5}>{tr("No bank account yet.", "ຍັງບໍ່ມີບັນຊີທະນາຄານ.")}</EmptyRow>}
          {s.banks.map((b) => (
            <tr key={b.id}>
              <td><b>{b.bank}</b></td>
              <td>{b.account_name}</td>
              <td className="mono">{b.account_number}</td>
              <td>{accountUse(b.use_for)}</td>
              <td style={{ textAlign: "right" }}>
                <button type="button" className="mini-btn flag" onClick={() => window.confirm(tr(`Remove ${b.bank} ${b.account_number}?`, `ລຶບ ${b.bank} ${b.account_number}?`)) && remove.mutate(b.id)}>{tr("Remove", "ລຶບ")}</button>
              </td>
            </tr>
          ))}
        </Table>
      </div>
      <div className="card">
        <h3 className="dash-h">{tr("Add bank account", "ເພີ່ມບັນຊີທະນາຄານ")}</h3>
        <Field label={tr("Bank", "ທະນາຄານ")}><input value={v.bank} onChange={(e) => setV({ ...v, bank: e.target.value })} placeholder={tr("e.g. BCEL", "ເຊັ່ນ BCEL")} /></Field>
        <Field label={tr("Account name", "ຊື່ບັນຊີ")}><input value={v.account_name} onChange={(e) => setV({ ...v, account_name: e.target.value })} /></Field>
        <Field label={tr("Account number", "ເລກບັນຊີ")}><input className="mono" value={v.account_number} onChange={(e) => setV({ ...v, account_number: e.target.value })} /></Field>
        <Field label={tr("Used for", "ໃຊ້ສຳລັບ")}>
          <select value={v.use_for} onChange={(e) => setV({ ...v, use_for: e.target.value })}>
            {["qr", "card", "both"].map((u) => <option key={u} value={u}>{accountUse(u)}</option>)}
          </select>
        </Field>
        <div className="modal-actions">
          <button type="button" className="submit-btn" disabled={!v.bank.trim() || !v.account_number.trim() || add.isPending} onClick={submit}>{tr("Add account", "ເພີ່ມບັນຊີ")}</button>
        </div>
      </div>
    </div>
  );
}

function Fx({ s }: { s: FinSettings }) {
  const dlg = useDialogs();
  const save = useSaveFx();
  const start = s.fx.length
    ? s.fx.map((r) => ({ currency: r.currency, buying: r.buying, selling: r.selling }))
    : [
        { currency: "USD", buying: s.till_fx.usd || 0, selling: s.till_fx.usd || 0 },
        { currency: "THB", buying: s.till_fx.thb || 0, selling: s.till_fx.thb || 0 },
      ];
  const [rates, setRates] = useState(start);
  const [cur, setCur] = useState("");
  const set = (i: number, k: "buying" | "selling", v: number) => setRates(rates.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  async function submit() {
    try {
      await save.mutateAsync(rates);
      dlg.success(tr("Rates saved", "ບັນທຶກອັດຕາແລ້ວ"), tr("USD and THB buying rates are today's till rate too.", "ອັດຕາຊື້ USD ແລະ THB ເປັນອັດຕາຂອງເຄື່ອງຂາຍມື້ນີ້ນຳ."));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="card" style={{ maxWidth: 760 }}>
      <p className="hint" style={{ marginTop: 0 }}>
        {tr(
          "Buying rate: what a guest's foreign-currency payment converts at when selling or checking out (USD and THB also become today's till rate). Selling rate: for goods the group buys priced in a foreign currency.",
          "ອັດຕາຊື້: ໃຊ້ແປງເງິນຕາຕ່າງປະເທດທີ່ແຂກຈ່າຍ (USD ແລະ THB ຈະເປັນອັດຕາຂອງເຄື່ອງຂາຍມື້ນີ້ນຳ). ອັດຕາຂາຍ: ສຳລັບສິນຄ້າທີ່ກຸ່ມຊື້ເປັນເງິນຕາຕ່າງປະເທດ.",
        )}
        {s.till_fx.day && ` ${tr("Till rate now", "ອັດຕາເຄື່ອງຂາຍປັດຈຸບັນ")} (${fmtDate(s.till_fx.day)}): USD ${s.till_fx.usd.toLocaleString()} · THB ${s.till_fx.thb.toLocaleString()}.`}
      </p>
      <Table head={[tr("Currency", "ສະກຸນເງິນ"), tr("Buying (to ₭)", "ອັດຕາຊື້ (ເປັນ ₭)"), tr("Selling (to ₭)", "ອັດຕາຂາຍ (ເປັນ ₭)"), ""]}>
        {rates.map((r, i) => (
          <tr key={r.currency}>
            <td><b>1 {r.currency}</b></td>
            <td><input type="number" min={0} className="fin-num wide" value={r.buying || ""} onChange={(e) => set(i, "buying", Number(e.target.value))} /></td>
            <td><input type="number" min={0} className="fin-num wide" value={r.selling || ""} onChange={(e) => set(i, "selling", Number(e.target.value))} /></td>
            <td style={{ textAlign: "right" }}>
              {!["USD", "THB"].includes(r.currency) && <button type="button" className="mini-btn flag" onClick={() => setRates(rates.filter((_, j) => j !== i))}>✕</button>}
            </td>
          </tr>
        ))}
      </Table>
      <div className="land-row" style={{ alignItems: "flex-end" }}>
        <Field label={tr("Add currency", "ເພີ່ມສະກຸນເງິນ")} style={{ maxWidth: 160 }}>
          <input value={cur} maxLength={3} onChange={(e) => setCur(e.target.value.toUpperCase())} placeholder={tr("e.g. CNY", "ເຊັ່ນ CNY")} />
        </Field>
        <button type="button" className="add-line-btn" style={{ marginBottom: 12 }} disabled={cur.length !== 3 || rates.some((r) => r.currency === cur)} onClick={() => { setRates([...rates, { currency: cur, buying: 0, selling: 0 }]); setCur(""); }}>
          + {tr("Add", "ເພີ່ມ")}
        </button>
      </div>
      <div className="modal-actions">
        <button type="button" className="submit-btn" disabled={save.isPending || rates.some((r) => !(r.buying > 0) || !(r.selling > 0))} onClick={submit}>{tr("Save rates", "ບັນທຶກອັດຕາ")}</button>
      </div>
    </div>
  );
}
