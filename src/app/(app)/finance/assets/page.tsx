"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak, today } from "@/lib/format";
import { useWorkspaces } from "@/components/shell/WorkspaceShell";
import { useAssetStatus, useAssets, useCreateAssets, useFinOutlets, useUpdateAsset, type Asset, type NewAsset } from "@/features/finance/api";
import { CATEGORIES, KpiCard, PropertySelect, Tabs, catLabel } from "@/features/finance/components";

type Tab = "list" | "add";
/** v249 Asset register: every unit has its own ID; depreciation flows into the Income Statement. */
export default function AssetsPage() {
  const ws = useWorkspaces();
  const addOnly = !!ws.data?.workspaces.find((w) => w.id === "finance")?.add_only;
  const [tab, setTab] = useState<Tab>("list");
  const shown = addOnly ? "add" : tab;
  return (
    <div className="subview">
      <Lede>
        {tr(
          "Everything the group owns that lasts more than a year. Monthly depreciation (price ÷ useful life ÷ 12) flows into the Income Statement automatically. Every asset has its own register ID — put it on its sticker so it can be matched back here.",
          "ທຸກສິ່ງທີ່ກຸ່ມເປັນເຈົ້າຂອງ ແລະ ໃຊ້ໄດ້ເກີນ 1 ປີ. ຄ່າເສື່ອມລາຍເດືອນ (ລາຄາ ÷ ອາຍຸການໃຊ້ ÷ 12) ເຂົ້າງົບກຳໄລຂາດທຶນອັດຕະໂນມັດ. ຊັບສິນແຕ່ລະອັນມີລະຫັດຂອງຕົນ — ຕິດສະຕິກເກີ ເພື່ອກວດທຽບໄດ້.",
        )}
      </Lede>
      {!addOnly && (
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          items={[
            ["list", tr("Register", "ທະບຽນ")],
            ["add", tr("Add new assets", "ເພີ່ມຊັບສິນໃໝ່")],
          ]}
        />
      )}
      {shown === "list" ? <Register /> : <AddAssets onSaved={() => !addOnly && setTab("list")} />}
    </div>
  );
}

function Register() {
  const [q, setQ] = useState("");
  const [prop, setProp] = useState("");
  const list = useAssets({ q: q.trim() || undefined, property_id: prop || undefined });
  const [editing, setEditing] = useState<Asset | null>(null);
  const [action, setAction] = useState<{ a: Asset; kind: "maintenance" | "remove" } | null>(null);
  const status = useAssetStatus();
  const dlg = useDialogs();
  const live = (list.data ?? []).filter((a) => a.status !== "removed");

  async function repaired(a: Asset) {
    try {
      await status.mutateAsync({ id: a.id, action: "repaired", note: "" });
      dlg.success(tr("Back in use", "ກັບມາໃຊ້ແລ້ວ"), `${a.code} — ${a.name}`);
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }

  return (
    <>
      <div className="kpi-row" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <KpiCard label={tr("Assets on register", "ຊັບສິນໃນທະບຽນ")} value={live.length} sub={tr(`${live.filter((a) => a.status === "maintenance").length} under maintenance`, `${live.filter((a) => a.status === "maintenance").length} ກຳລັງສ້ອມແປງ`)} />
        <KpiCard tone="moss" label={tr("Book value now", "ມູນຄ່າປັດຈຸບັນ")} value={lak(live.reduce((s, a) => s + a.book_value, 0))} sub={tr(`bought for ${lak(live.reduce((s, a) => s + a.price, 0))}`, `ຊື້ມາ ${lak(live.reduce((s, a) => s + a.price, 0))}`)} />
        <KpiCard tone="gold" label={tr("Depreciation / month", "ຄ່າເສື່ອມ / ເດືອນ")} value={lak(live.filter((a) => a.book_value > 0).reduce((s, a) => s + a.monthly, 0))} sub={tr("Goes into the Income Statement", "ເຂົ້າງົບກຳໄລຂາດທຶນ")} />
      </div>
      <div className="land-row">
        <Field label={tr("Search name or asset ID", "ຊອກຊື່ ຫຼື ລະຫັດຊັບສິນ")} grow={2}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("e.g. Ice machine or AST-0003", "ເຊັ່ນ ເຄື່ອງເຮັດນ້ຳກ້ອນ ຫຼື AST-0003")} />
        </Field>
        <Field label={tr("Property", "ຣີສອດ")}>
          <PropertySelect value={prop} onChange={setProp} />
        </Field>
      </div>
      <DataState loading={list.isLoading} error={list.error}>
        <Table head={[tr("ID", "ລະຫັດ"), tr("Asset", "ຊັບສິນ"), tr("Category", "ປະເພດ"), tr("Property / outlet", "ຣີສອດ / ຈຸດຂາຍ"), tr("Bought", "ວັນຊື້"), tr("Price", "ລາຄາ"), tr("Per month", "ຕໍ່ເດືອນ"), tr("Book value", "ມູນຄ່າປັດຈຸບັນ"), tr("Status", "ສະຖານະ"), ""]}>
          {(list.data ?? []).length === 0 && <EmptyRow cols={10}>{tr("No assets yet.", "ຍັງບໍ່ມີຊັບສິນ.")}</EmptyRow>}
          {(list.data ?? []).map((a) => (
            <tr key={a.id} style={a.status === "removed" ? { opacity: 0.55 } : undefined}>
              <td className="mono">{a.code}</td>
              <td>
                <b>{a.name}</b>
                {a.status === "maintenance" && a.maint_note && <div className="hint">🔧 {a.maint_note}</div>}
                {a.status === "removed" && <div className="hint">{a.removed_reason}</div>}
              </td>
              <td>{catLabel(a.category) || "—"}</td>
              <td>
                {a.property || "—"}
                {a.outlet && <div className="hint">{a.outlet}</div>}
              </td>
              <td style={{ whiteSpace: "nowrap" }}>{fmtDate(a.date)}</td>
              <td className="mono">{lak(a.price)}</td>
              <td className="mono">{a.status === "removed" ? "—" : lak(a.monthly)}</td>
              <td className="mono">{a.status === "removed" ? "—" : lak(a.book_value)}</td>
              <td>
                {a.status === "in_use" ? (
                  <span className="tag-ok">{tr("In use", "ກຳລັງໃຊ້")}</span>
                ) : a.status === "maintenance" ? (
                  <span className="tag-pending">{tr("Under maintenance", "ກຳລັງສ້ອມແປງ")}</span>
                ) : (
                  <span className="tag-muted">{tr(`Removed ${fmtDate(a.removed_on)}`, `ຕັດອອກ ${fmtDate(a.removed_on)}`)}</span>
                )}
              </td>
              <td>
                {a.status !== "removed" && (
                  <select
                    className="fin-act"
                    value=""
                    aria-label={tr("Actions", "ຈັດການ")}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === "sticker") printSticker(a);
                      else if (v === "edit") setEditing(a);
                      else if (v === "maintenance" || v === "remove") setAction({ a, kind: v });
                      else if (v === "repaired") repaired(a);
                    }}
                  >
                    <option value="">{tr("Actions…", "ຈັດການ…")}</option>
                    <option value="sticker">{tr("Print sticker", "ພິມສະຕິກເກີ")}</option>
                    <option value="edit">{tr("Edit", "ແກ້ໄຂ")}</option>
                    {a.status === "in_use" ? (
                      <option value="maintenance">{tr("Mark under maintenance", "ໝາຍວ່າກຳລັງສ້ອມແປງ")}</option>
                    ) : (
                      <option value="repaired">{tr("Maintenance done — back in use", "ສ້ອມແລ້ວ — ກັບມາໃຊ້")}</option>
                    )}
                    <option value="remove">{a.status === "maintenance" ? tr("Not fixable — remove", "ສ້ອມບໍ່ໄດ້ — ຕັດອອກ") : tr("Broken / remove", "ເພ / ຕັດອອກ")}</option>
                  </select>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </DataState>
      <Modal wide open={!!editing} onClose={() => setEditing(null)} title={editing ? tr(`Edit — ${editing.code}`, `ແກ້ໄຂ — ${editing.code}`) : ""}>
        {editing && <EditAsset key={editing.id} a={editing} onDone={() => setEditing(null)} />}
      </Modal>
      <Modal wide
        open={!!action}
        onClose={() => setAction(null)}
        title={action ? (action.kind === "remove" ? tr(`Remove ${action.a.name}?`, `ຕັດ ${action.a.name} ອອກ?`) : tr(`Under maintenance — ${action.a.name}`, `ສ້ອມແປງ — ${action.a.name}`)) : ""}
      >
        {action && <StatusForm key={action.a.id + action.kind} a={action.a} kind={action.kind} onDone={() => setAction(null)} />}
      </Modal>
    </>
  );
}

function StatusForm({ a, kind, onDone }: { a: Asset; kind: "maintenance" | "remove"; onDone: () => void }) {
  const status = useAssetStatus();
  const dlg = useDialogs();
  const [note, setNote] = useState(kind === "remove" && a.status === "maintenance" ? tr("Maintenance unsuccessful — not worth repairing", "ສ້ອມບໍ່ສຳເລັດ — ບໍ່ຄຸ້ມທີ່ຈະສ້ອມ") : "");
  async function save() {
    try {
      await status.mutateAsync({ id: a.id, action: kind, note });
      onDone();
      dlg.success(kind === "remove" ? tr("Removed", "ຕັດອອກແລ້ວ") : tr("Marked under maintenance", "ໝາຍວ່າກຳລັງສ້ອມແປງແລ້ວ"), `${a.code} — ${a.name}`);
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <p className="hint" style={{ marginTop: 0 }}>
        {kind === "remove"
          ? tr(
              `It comes off the register now, and its remaining value (${lak(a.book_value)}) goes into this month's depreciation instead of being spread over the rest of its life. Logged in the audit log.`,
              `ຈະອອກຈາກທະບຽນທັນທີ ແລະ ມູນຄ່າທີ່ເຫຼືອ (${lak(a.book_value)}) ຈະເຂົ້າຄ່າເສື່ອມຂອງເດືອນນີ້ທັງໝົດ. ບັນທຶກໄວ້ໃນບັນທຶກກວດສອບ.`,
            )
          : tr("It stays on the register and keeps depreciating, but is flagged out of service until it is marked repaired.", "ຍັງຢູ່ໃນທະບຽນ ແລະ ຍັງຄິດຄ່າເສື່ອມ ແຕ່ໝາຍວ່າໃຊ້ບໍ່ໄດ້ ຈົນກວ່າຈະໝາຍວ່າສ້ອມແລ້ວ.")}
      </p>
      <Field label={kind === "remove" ? tr("What happened?", "ເກີດຫຍັງຂຶ້ນ?") : tr("What's wrong? (optional)", "ເສຍຫຍັງ? (ບໍ່ບັງຄັບ)")}>
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={kind === "remove" ? tr("e.g. Engine failure, not worth repairing", "ເຊັ່ນ ເຄື່ອງຈັກເພ, ບໍ່ຄຸ້ມສ້ອມ") : tr("e.g. Compressor not cooling", "ເຊັ່ນ ຄອມເພຣສເຊີບໍ່ເຢັນ")} />
      </Field>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>
          {tr("Cancel", "ຍົກເລີກ")}
        </button>
        <button type="button" className={kind === "remove" ? "submit-btn danger" : "submit-btn"} disabled={status.isPending || (kind === "remove" && !note.trim())} onClick={save}>
          {kind === "remove" ? tr("Remove from register", "ຕັດອອກຈາກທະບຽນ") : tr("Mark under maintenance", "ໝາຍວ່າກຳລັງສ້ອມແປງ")}
        </button>
      </div>
    </div>
  );
}

function AssetFields({ v, set, edit }: { v: NewAsset; set: (v: NewAsset) => void; edit?: boolean }) {
  const outlets = useFinOutlets();
  const shownOutlets = (outlets.data ?? []).filter((o) => !v.property_id || o.property_id === v.property_id);
  return (
    <>
      <div className="land-row">
        <Field label={tr("Asset name", "ຊື່ຊັບສິນ")} grow={2}>
          <input value={v.name} onChange={(e) => set({ ...v, name: e.target.value })} placeholder={tr("e.g. Ice machine", "ເຊັ່ນ ເຄື່ອງເຮັດນ້ຳກ້ອນ")} />
        </Field>
        <Field label={tr("Category", "ປະເພດ")}>
          <select value={v.category} onChange={(e) => set({ ...v, category: e.target.value })}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {catLabel(c)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={tr("Asset ID / barcode", "ລະຫັດ / ບາໂຄດ")} hint={edit ? undefined : tr("Blank = automatic (AST-0001…)", "ວ່າງ = ອອກໃຫ້ອັດຕະໂນມັດ (AST-0001…)")}>
          <input className="mono" value={v.code} onChange={(e) => set({ ...v, code: e.target.value })} placeholder="AST-…" />
        </Field>
      </div>
      <div className="land-row">
        <Field label={tr("Property", "ຣີສອດ")}>
          <PropertySelect value={v.property_id} onChange={(p) => set({ ...v, property_id: p, outlet_id: "" })} allLabel={tr("Where I signed in", "ຣີສອດທີ່ເຂົ້າລະບົບ")} />
        </Field>
        <Field label={tr("Outlet (optional)", "ຈຸດຂາຍ (ບໍ່ບັງຄັບ)")}>
          <select value={v.outlet_id} onChange={(e) => set({ ...v, outlet_id: e.target.value })}>
            <option value="">{tr("— Not outlet-specific —", "— ບໍ່ສະເພາະຈຸດຂາຍ —")}</option>
            {shownOutlets.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
                {!v.property_id ? ` · ${o.property}` : ""}
              </option>
            ))}
          </select>
        </Field>
        <Field label={tr("Date bought", "ວັນທີຊື້")}>
          <input type="date" value={v.date} onChange={(e) => e.target.value && set({ ...v, date: e.target.value })} />
        </Field>
      </div>
      <div className="land-row">
        {!edit && (
          <Field label={tr("Quantity", "ຈຳນວນ")} style={{ maxWidth: 110 }}>
            <input type="number" min={1} value={v.qty} onChange={(e) => set({ ...v, qty: Math.max(1, Number(e.target.value) || 1) })} />
          </Field>
        )}
        <Field label={edit ? tr("Price (₭)", "ລາຄາ (₭)") : tr("Purchase price (₭) — total for all of them", "ລາຄາຊື້ (₭) — ລວມທັງໝົດ")}>
          <input type="number" min={0} value={v.price || ""} onChange={(e) => set({ ...v, price: Number(e.target.value) })} />
        </Field>
        <Field label={tr("Useful life (years)", "ອາຍຸການໃຊ້ (ປີ)")} style={{ maxWidth: 150 }}>
          <input type="number" min={0.5} step={0.5} value={v.life} onChange={(e) => set({ ...v, life: Number(e.target.value) })} />
        </Field>
      </div>
    </>
  );
}

const blank = (): NewAsset => ({ code: "", name: "", category: CATEGORIES[0], property_id: "", outlet_id: "", date: today(), qty: 1, price: 0, life: 5 });

function AddAssets({ onSaved }: { onSaved: () => void }) {
  const dlg = useDialogs();
  const save = useCreateAssets();
  const [v, setV] = useState<NewAsset>(blank);
  const [list, setList] = useState<NewAsset[]>([]);
  const units = list.reduce((s, a) => s + a.qty, 0);
  const ok = v.name.trim() && v.price > 0 && v.life > 0;

  async function submit() {
    try {
      const res = await save.mutateAsync(list);
      setList([]);
      dlg.success(
        tr(`${res.saved} asset(s) saved`, `ບັນທຶກຊັບສິນ ${res.saved} ລາຍການແລ້ວ`),
        tr(`IDs: ${res.codes.join(", ")} — depreciation starts the month each was bought.`, `ລະຫັດ: ${res.codes.join(", ")} — ຄ່າເສື່ອມເລີ່ມເດືອນທີ່ຊື້.`),
      );
      onSaved();
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }

  return (
    <div className="card">
      <AssetFields v={v} set={setV} />
      <p className="hint">
        {tr(
          'Buying more than one? Each one is registered — and depreciated — separately. Leave the ID blank to auto-number them, or give a base code (e.g. "FRIDGE") and they are saved as FRIDGE-1, FRIDGE-2…',
          'ຊື້ຫຼາຍອັນ? ແຕ່ລະອັນຈະລົງທະບຽນ ແລະ ຄິດຄ່າເສື່ອມແຍກກັນ. ປ່ອຍລະຫັດວ່າງ ເພື່ອໃຫ້ອອກເລກອັດຕະໂນມັດ, ຫຼື ໃສ່ລະຫັດຫຼັກ (ເຊັ່ນ "FRIDGE") ຈະໄດ້ FRIDGE-1, FRIDGE-2…',
        )}
      </p>
      <button
        type="button"
        className="add-line-btn"
        disabled={!ok}
        onClick={() => {
          setList([...list, { ...v, name: v.name.trim() }]);
          setV({ ...blank(), category: v.category, property_id: v.property_id, outlet_id: v.outlet_id, date: v.date, life: v.life });
        }}
      >
        + {tr("Add to the list", "ເພີ່ມເຂົ້າລາຍການ")}
      </button>
      <Table head={[tr("ID", "ລະຫັດ"), tr("Asset", "ຊັບສິນ"), tr("Category", "ປະເພດ"), tr("Date", "ວັນທີ"), tr("Qty", "ຈຳນວນ"), tr("Price", "ລາຄາ"), tr("Life", "ອາຍຸ"), ""]}>
        {list.length === 0 && <EmptyRow cols={8}>{tr("Build the list above, then save it.", "ສ້າງລາຍການຂ້າງເທິງ ແລ້ວກົດບັນທຶກ.")}</EmptyRow>}
        {list.map((a, i) => (
          <tr key={i}>
            <td className="mono">{a.code || tr("auto", "ອັດຕະໂນມັດ")}</td>
            <td>{a.name}</td>
            <td>{catLabel(a.category)}</td>
            <td>{fmtDate(a.date)}</td>
            <td className="mono">{a.qty}</td>
            <td className="mono">{lak(a.price)}</td>
            <td className="mono">{tr(`${a.life} yrs`, `${a.life} ປີ`)}</td>
            <td style={{ textAlign: "right" }}>
              <button type="button" className="mini-btn flag" onClick={() => setList(list.filter((_, j) => j !== i))}>
                ✕
              </button>
            </td>
          </tr>
        ))}
      </Table>
      <div className="modal-actions">
        <button type="button" className="submit-btn" disabled={!list.length || save.isPending} onClick={submit}>
          {tr(`Save to system — ${units} unit(s), ${lak(list.reduce((s, a) => s + a.price, 0))}`, `ບັນທຶກເຂົ້າລະບົບ — ${units} ອັນ, ${lak(list.reduce((s, a) => s + a.price, 0))}`)}
        </button>
      </div>
    </div>
  );
}

function EditAsset({ a, onDone }: { a: Asset; onDone: () => void }) {
  const dlg = useDialogs();
  const upd = useUpdateAsset();
  const [v, setV] = useState<NewAsset>({
    code: a.code, name: a.name, category: a.category || CATEGORIES[0], property_id: a.property_id ?? "", outlet_id: a.outlet_id ?? "",
    date: a.date ?? today(), qty: 1, price: a.price, life: a.life || 5,
  });
  async function save() {
    try {
      await upd.mutateAsync({ id: a.id, ...v });
      onDone();
      dlg.success(tr("Saved", "ບັນທຶກແລ້ວ"), tr("Logged for the GM / COO.", "ບັນທຶກໃຫ້ GM / COO ເຫັນແລ້ວ."));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <AssetFields v={v} set={setV} edit />
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>
          {tr("Cancel", "ຍົກເລີກ")}
        </button>
        <button type="button" className="submit-btn" disabled={upd.isPending || !v.name.trim() || !(v.price > 0) || !(v.life > 0)} onClick={save}>
          {tr("Save changes", "ບັນທຶກການແກ້ໄຂ")}
        </button>
      </div>
    </div>
  );
}

/** A small printable label: register ID as a big code + name, property and date */
function printSticker(a: Asset) {
  const w = window.open("", "_blank", "width=420,height=320");
  if (!w) return;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(a.code)}</title><style>
    @page { size: 60mm 40mm; margin: 0 }
    body { margin: 0; font-family: "Noto Sans Lao", Arial, sans-serif; }
    .s { width: 60mm; height: 40mm; box-sizing: border-box; padding: 3mm 4mm; display: flex; flex-direction: column; justify-content: space-between; border: 1px dashed #999; }
    .g { font-size: 8pt; letter-spacing: .08em; text-transform: uppercase; color: #555 }
    .c { font: 700 22pt/1 "Courier New", monospace; letter-spacing: .04em }
    .n { font-size: 9pt; font-weight: 700 } .m { font-size: 7.5pt; color: #444 }
  </style></head><body><div class="s"><div class="g">Yorlapa Group · Asset</div><div class="c">${esc(a.code)}</div>    <div><div class="n">${esc(a.name)}</div><div class="m">${esc([a.property, a.outlet].filter(Boolean).join(" · "))} · ${esc(a.date ?? "")}</div></div></div>
    <script>window.onload=()=>{window.print();}</script></body></html>`);
  w.document.close();
}
