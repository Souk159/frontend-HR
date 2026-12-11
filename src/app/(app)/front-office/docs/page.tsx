"use client";

import { useState } from "react";
import { DataState, Field, Lede, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useFoState, useSaveSettings } from "@/features/frontoffice/api";

const MAX = 1_000_000;

/** v249 fo-docs: one design for every invoice and receipt — logo, two header lines, accent colour, footer text or footer image. Shared with the desktop till. */
export default function FoDocs() {
  const s = useFoState();
  return (
    <div className="subview">
      <Lede>{tr("How invoices and receipts look — at the desk and on the web. Logo, heading lines, colour and footer.", "ຮູບແບບໃບແຈ້ງໜີ້ ແລະ ໃບຮັບເງິນ — ທັງຢູ່ເຄົາເຕີ ແລະ ໃນເວັບ. ໂລໂກ້, ຫົວເອກະສານ, ສີ ແລະ ທ້າຍເອກະສານ.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>{s.data && <DocForm key={s.data.property.id} initial={s.data.doc ?? {}} name={s.data.property.name} fo={s.data.is_fo} />}</DataState>
    </div>
  );
}

function DocForm({ initial, name, fo }: { initial: Record<string, string>; name: string; fo: boolean }) {
  const dlg = useDialogs();
  const save = useSaveSettings();
  const [d, setD] = useState<Record<string, string>>({ accent: "#1b3a34", ...initial });
  const set = (k: string) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value });
  function pick(k: "logo" | "footer_img") {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      e.target.value = "";
      if (!f) return;
      if (!f.type.startsWith("image/")) return dlg.error(tr("Pick an image", "ເລືອກຮູບພາບ"), new Error(f.name));
      if (f.size > MAX) return dlg.error(tr("The image is too big", "ຮູບໃຫຍ່ເກີນໄປ"), new Error(tr("Use an image under 1 MB.", "ໃຊ້ຮູບບໍ່ເກີນ 1 MB.")));
      const rd = new FileReader();
      rd.onload = () => setD((x) => ({ ...x, [k]: String(rd.result) }));
      rd.readAsDataURL(f);
    };
  }
  async function submit() {
    try {
      await save.mutateAsync({ doc: d });
      dlg.success(tr("Saved — every invoice and receipt uses this design", "ບັນທຶກແລ້ວ — ໃບແຈ້ງໜີ້ ແລະ ໃບຮັບເງິນທຸກໃບໃຊ້ແບບນີ້"), "");
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  const accent = /^#[0-9a-f]{6}$/i.test(d.accent || "") ? d.accent : "#1b3a34";
  return (
    <div className="dash-grid">
      <div className="card">
        <div className="fo-form">
          <Field label={tr("Logo", "ໂລໂກ້")}>
            <input type="file" accept="image/*" disabled={!fo} onChange={pick("logo")} />
            {d.logo && fo && <button type="button" className="mini-btn" onClick={() => setD({ ...d, logo: "" })}>✕</button>}
          </Field>
          <Field label={tr("Heading line 1", "ຫົວເອກະສານ ແຖວ 1")}><input value={d.line1 ?? ""} disabled={!fo} onChange={set("line1")} placeholder={name} /></Field>
          <Field label={tr("Heading line 2", "ຫົວເອກະສານ ແຖວ 2")}><input value={d.line2 ?? ""} disabled={!fo} onChange={set("line2")} placeholder={tr("Address · phone · tax ID", "ທີ່ຢູ່ · ເບີໂທ · ເລກອາກອນ")} /></Field>
          <Field label={tr("Colour", "ສີ")}><input type="color" value={accent} disabled={!fo} onChange={set("accent")} /></Field>
          <Field label={tr("Footer text", "ຂໍ້ຄວາມທ້າຍ")}><textarea rows={3} value={d.footer ?? ""} disabled={!fo} onChange={set("footer")} /></Field>
          <Field label={tr("Footer image (replaces the text)", "ຮູບທ້າຍ (ແທນຂໍ້ຄວາມ)")}>
            <input type="file" accept="image/*" disabled={!fo} onChange={pick("footer_img")} />
            {d.footer_img && fo && <button type="button" className="mini-btn" onClick={() => setD({ ...d, footer_img: "" })}>✕</button>}
          </Field>
        </div>
        {fo && <button type="button" className="mini-btn primary" disabled={save.isPending} onClick={submit}>{tr("Save", "ບັນທຶກ")}</button>}
      </div>
      <div className="card doc-preview">
        {/* eslint-disable-next-line @next/next/no-img-element -- data URL preview */}
        {/^data:image\//.test(d.logo || "") && <img src={d.logo} alt="" style={{ maxHeight: 70 }} />}
        <h2 style={{ color: accent, margin: "4px 0" }}>{d.line1 || name}</h2>
        {d.line2 && <p className="hint">{d.line2}</p>}
        <h4 style={{ color: accent }}>{tr("Invoice", "ໃບແຈ້ງໜີ້")} R-0001</h4>
        <div style={{ background: accent, color: "#fff", padding: "4px 8px", fontSize: 12 }}>{tr("Item", "ລາຍການ")}</div>
        <div style={{ padding: "4px 8px", borderBottom: "1px solid #ddd", fontSize: 12 }}>{tr("Room", "ຫ້ອງ")} 101 · 2 × 500,000 ₭</div>
        {/* eslint-disable-next-line @next/next/no-img-element -- data URL preview */}
        {/^data:image\//.test(d.footer_img || "") ? <img src={d.footer_img} alt="" style={{ maxHeight: 90, marginTop: 14 }} /> : <p className="hint" style={{ whiteSpace: "pre-line", marginTop: 14 }}>{d.footer || "ຂອບໃຈທີ່ມາພັກກັບພວກເຮົາ — Thank you for staying with us"}</p>}
      </div>
    </div>
  );
}
