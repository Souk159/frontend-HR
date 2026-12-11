"use client";

import { useState } from "react";
import { Field, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useCreateStore, useInvItems, useInvOutlets, useInvProperties, type InvItem, type ItemInput } from "./api";

export const qty = (n: number) => (Math.round(n * 1000) / 1000).toLocaleString("en-US");

/** Outlet (stock location) picker; stores are marked */
export function OutletSelect({ value, onChange, all, exclude }: { value: string; onChange: (v: string) => void; all?: string; exclude?: string }) {
  const o = useInvOutlets();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {all !== undefined && <option value="">{all}</option>}
      {all === undefined && !value && <option value="">{tr("— pick —", "— ເລືອກ —")}</option>}
      {(o.data ?? [])
        .filter((x) => x.id !== exclude)
        .map((x) => (
          <option key={x.id} value={x.id}>
            {x.is_store ? "🏬 " : ""}
            {x.name} · {x.property}
          </option>
        ))}
    </select>
  );
}

/**
 * Pick a catalog item by typing its name or scanning / typing its barcode.
 * onPick gets the item, or null with the typed text when it isn't in the catalog yet.
 */
export function ItemPicker({ onPick, placeholder, only }: { onPick: (item: InvItem | null, typed: string) => void; placeholder?: string; only?: (i: InvItem) => boolean }) {
  const items = useInvItems();
  const [text, setText] = useState("");
  const list = (items.data ?? []).filter((i) => !only || only(i));
  function resolve(v: string) {
    const t = v.trim().toLowerCase();
    if (!t) return onPick(null, "");
    const hit = list.find((i) => i.name.toLowerCase() === t || (i.barcode && i.barcode.toLowerCase() === t) || `${i.name} · ${i.barcode}`.toLowerCase() === t);
    onPick(hit ?? null, v.trim());
  }
  return (
    <>
      <input
        value={text}
        list="inv-items"
        placeholder={placeholder ?? tr("Type a name or scan a barcode…", "ພິມຊື່ ຫຼື ສະແກນບາໂຄດ…")}
        onChange={(e) => {
          setText(e.target.value);
          resolve(e.target.value);
        }}
        onKeyDown={(e) => e.key === "Enter" && resolve(text)}
      />
      <datalist id="inv-items">
        {list.map((i) => (
          <option key={i.id} value={i.barcode ? `${i.name} · ${i.barcode}` : i.name}>
            {i.unit}
          </option>
        ))}
      </datalist>
    </>
  );
}

/** Shown when a resort has no central store yet — one click makes it */
export function StoreBanner() {
  const o = useInvOutlets();
  const props = useInvProperties();
  const create = useCreateStore();
  const dlg = useDialogs();
  const missing = (props.data ?? []).filter((p) => !(o.data ?? []).some((x) => x.is_store && x.property_id === p.id));
  if (!o.data || missing.length === 0) return null;
  return (
    <div className="pay-period">
      <span>{tr("No central store yet for", "ຍັງບໍ່ມີສາງກາງສຳລັບ")}</span>
      {missing.map((p) => (
        <button
          key={p.id}
          type="button"
          className="mini-btn"
          disabled={create.isPending}
          onClick={async () => {
            try {
              await create.mutateAsync(p.id);
              dlg.success(tr("Central store created", "ສ້າງສາງກາງແລ້ວ"), p.name);
            } catch (e) {
              dlg.error(tr("Could not create", "ສ້າງບໍ່ໄດ້"), e);
            }
          }}
        >
          + {tr(`Create for ${p.name}`, `ສ້າງໃຫ້ ${p.name}`)}
        </button>
      ))}
    </div>
  );
}

export const kindLabel = (k: string) =>
  ({
    receive: tr("Received", "ຮັບເຂົ້າ"),
    transfer_in: tr("Transfer in", "ຮັບໂອນ"),
    transfer_out: tr("Transfer out", "ໂອນອອກ"),
    direct_use: tr("Used directly", "ໃຊ້ໂດຍກົງ"),
    to_project: tr("To a project", "ໄປໂຄງການ"),
    to_asset: tr("To asset register", "ໄປທະບຽນຊັບສິນ"),
    sale: tr("Sold (POS)", "ຂາຍ (POS)"),
    count: tr("Matched to count", "ປັບຕາມການນັບ"),
    correction: tr("Correction", "ແກ້ໄຂ"),
    damaged: tr("Damaged", "ເສຍຫາຍ"),
    expired: tr("Expired", "ໝົດອາຍຸ"),
    staff: tr("Given to staff", "ໃຫ້ພະນັກງານ"),
  })[k] ?? k;

const UNITS = ["piece", "kg", "g", "L", "ml", "bottle", "can", "pack", "bag", "box", "bunch", "crate", "set", "cup"];

/** The fields of a catalog item */
export function ItemFields({ v, set }: { v: ItemInput; set: (v: ItemInput) => void }) {
  return (
    <>
      <div className="land-row">
        <Field label={tr("Name", "ຊື່")} grow={2}><input value={v.name} onChange={(e) => set({ ...v, name: e.target.value })} /></Field>
        <Field label={tr("Lao name", "ຊື່ລາວ")} grow={2}><input value={v.name_lo} onChange={(e) => set({ ...v, name_lo: e.target.value })} /></Field>
      </div>
      <div className="land-row">
        <Field label={tr("Unit", "ຫົວໜ່ວຍ")}>
          <input list="inv-units" value={v.unit} onChange={(e) => set({ ...v, unit: e.target.value })} />
          <datalist id="inv-units">{UNITS.map((u) => <option key={u} value={u} />)}</datalist>
        </Field>
        <Field label={tr("Barcode", "ບາໂຄດ")}><input className="mono" value={v.barcode} onChange={(e) => set({ ...v, barcode: e.target.value })} /></Field>
        <Field label={tr("Category", "ໝວດ")}><input value={v.category} onChange={(e) => set({ ...v, category: e.target.value })} /></Field>
        <Field label={tr("Type", "ປະເພດ")}>
          <select value={v.kind} onChange={(e) => set({ ...v, kind: e.target.value as "raw" | "goods" })}>
            <option value="goods">{tr("Goods", "ສິນຄ້າ")}</option>
            <option value="raw">{tr("Kitchen ingredient", "ວັດຖຸດິບຄົວ")}</option>
          </select>
        </Field>
      </div>
      <div className="land-row">
        <Field label={tr("Last cost per unit (₭)", "ຕົ້ນທຶນລ່າສຸດ/ໜ່ວຍ (₭)")}><input type="number" min={0} value={v.last_cost || ""} onChange={(e) => set({ ...v, last_cost: Number(e.target.value) })} /></Field>
        <Field label={tr("Default minimum", "ຂັ້ນຕ່ຳ")}><input type="number" min={0} value={v.default_min || ""} onChange={(e) => set({ ...v, default_min: Number(e.target.value) })} /></Field>
      </div>
    </>
  );
}

