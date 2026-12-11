"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DataState, EmptyRow, Field, Lede, Table, Tag, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak } from "@/lib/format";
import { Tabs } from "@/features/finance/components";
import {
  uploadMenuPhoto, useAddCategory, useAddons, useCategories, useDeleteAddon, useDeleteCategory, useDeleteMenu, useEditMenu, useMenu, useOtherRequests,
  useRequestAddon, useRequestMenuItem, type MenuItem,
} from "@/features/outlets/api";
import { MenuThumb, OutletFilter, RequestsTable, useStationOptions } from "@/features/outlets/fnb";

type Tab = "add" | "cat" | "name" | "photo" | "addon" | "list" | "status";
const TABS: Tab[] = ["add", "cat", "name", "photo", "addon", "list", "status"];

/** v249 Menu editing: add items (with approval), categories, names, photos, add-ons, prices & printers, approval status. */
export default function MenuPage() {
  return (
    <Suspense>
      <Menu />
    </Suspense>
  );
}

function Menu() {
  const router = useRouter();
  const asked = useSearchParams().get("tab") as Tab | null;
  const [tab, setTab] = useState<Tab>(asked && TABS.includes(asked) ? asked : "add");
  const pending = useOtherRequests("fnb", false);
  const n = (pending.data ?? []).filter((r) => r.type === "new_menu_item" || r.type === "new_menu_addon").length;
  const go = (t: Tab) => {
    setTab(t);
    router.replace(t === "add" ? "/outlets/menu" : `/outlets/menu?tab=${t}`, { scroll: false });
  };
  return (
    <div className="subview">
      <Lede>{tr("Everything on the menu the servers order from — add items, move them between categories, rename them, set add-ons, upload a photo, and choose which printer each ticket comes out on.", "ທຸກຢ່າງໃນເມນູທີ່ພະນັກງານສັ່ງ — ເພີ່ມເມນູ, ຍ້າຍໝວດ, ປ່ຽນຊື່, ຕັ້ງຕົວເລືອກເສີມ, ອັບໂຫຼດຮູບ ແລະ ເລືອກວ່າບິນອອກເຄື່ອງພິມໃດ.")}</Lede>
      <Tabs<Tab>
        value={tab}
        onChange={go}
        items={[
          ["add", tr("Add new menu", "ເພີ່ມເມນູໃໝ່")],
          ["cat", tr("Edit category", "ແກ້ໄຂໝວດ")],
          ["name", tr("Edit name", "ແກ້ໄຂຊື່")],
          ["photo", tr("Edit photo", "ແກ້ໄຂຮູບ")],
          ["addon", tr("Additional cost", "ຕົວເລືອກເສີມ")],
          ["list", tr("Menu list (price, printers, delete)", "ລາຍການເມນູ (ລາຄາ, ເຄື່ອງພິມ, ລຶບ)")],
          ["status", <>{tr("Approval status", "ສະຖານະອະນຸມັດ")}{n > 0 && <span className="tab-badge">{n}</span>}</>],
        ]}
      />
      {tab === "add" && <AddItem />}
      {tab === "cat" && <Categories />}
      {tab === "name" && <Names />}
      {tab === "photo" && <Photos />}
      {tab === "addon" && <Addons />}
      {tab === "list" && <MenuList />}
      {tab === "status" && <Status />}
    </div>
  );
}

/** Search + category filter shared by the item tabs. */
function useFiltered() {
  const [outlet, setOutlet] = useState("");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const menu = useMenu(outlet);
  const cats = useCategories();
  const s = q.trim().toLowerCase();
  const items = (menu.data ?? []).filter((m) => (!s || `${m.name} ${m.name_lo}`.toLowerCase().includes(s)) && (!cat || String(m.category_id) === cat));
  const bar = (
    <div className="land-row">
      <Field label={tr("Search menu items", "ຊອກຫາເມນູ")} grow={2}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍" /></Field>
      <Field label={tr("Filter by category", "ກັ່ນຕອງຕາມໝວດ")}>
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">{tr("All categories", "ທຸກໝວດ")}</option>
          {(cats.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label={tr("Outlet", "ຈຸດຂາຍ")}><OutletFilter value={outlet} onChange={setOutlet} allLabel={tr("All outlets", "ທຸກຈຸດ")} /></Field>
      {(q || cat) && <button type="button" className="mini-btn" style={{ alignSelf: "flex-end", marginBottom: 6 }} onClick={() => { setQ(""); setCat(""); }}>✕ {tr("Clear", "ລ້າງ")}</button>}
    </div>
  );
  return { menu, items, bar };
}

function AddItem() {
  const dlg = useDialogs();
  const cats = useCategories();
  const req = useRequestMenuItem();
  const [v, setV] = useState({ name: "", category_id: 0, price: "", station: "Hot", outlet_id: "", image_url: "" });
  const st = useStationOptions();
  const [uploading, setUploading] = useState(false);
  const cat = v.category_id || cats.data?.[0]?.id || 0;
  async function pick(f: File | undefined) {
    if (!f) return;
    setUploading(true);
    try {
      const url = await uploadMenuPhoto(f);
      setV((x) => ({ ...x, image_url: url }));
    } catch (e) {
      dlg.error(tr("Could not upload the photo", "ອັບໂຫຼດຮູບບໍ່ໄດ້"), e);
    } finally {
      setUploading(false);
    }
  }
  async function submit() {
    try {
      const r = await req.mutateAsync({ name: v.name.trim(), category_id: cat, price: Number(v.price) || 0, station: v.station, outlet_id: v.outlet_id || null, image_url: v.image_url });
      dlg.success(
        r.status === "approved" ? tr(`${v.name} added`, `ເພີ່ມ ${v.name} ແລ້ວ`) : tr(`${v.name} sent for approval`, `ສົ່ງ ${v.name} ຂໍອະນຸມັດແລ້ວ`),
        r.status === "approved" ? tr("No approval needed — the tills get it at their next sync.", "ບໍ່ຕ້ອງອະນຸມັດ — ເຄື່ອງຂາຍໄດ້ຮັບຕອນ sync ເທື່ອຕໍ່ໄປ.") : tr("It shows on the Table screen once it is approved.", "ຈະສະແດງໃນໜ້າໂຕະ ເມື່ອອະນຸມັດແລ້ວ."),
      );
      setV({ name: "", category_id: v.category_id, price: "", station: v.station, outlet_id: v.outlet_id, image_url: "" });
    } catch (e) {
      dlg.error(tr("Could not send", "ສົ່ງບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="fnb-side">
      <div className="card">
        <h3 className="dash-h">{tr("Add a menu item", "ເພີ່ມເມນູ")}</h3>
        <div className="land-row">
          <Field label={tr("Category", "ໝວດ")}>
            <select value={cat} onChange={(e) => setV({ ...v, category_id: Number(e.target.value) })}>
              {(cats.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label={tr("Station (printer)", "ສະຖານີ (ເຄື່ອງພິມ)")}>
            <select value={v.station} onChange={(e) => setV({ ...v, station: e.target.value })}>
              {st.forOutlet(v.outlet_id).map((s) => <option key={s} value={s}>{st.label(s)}</option>)}
            </select>
          </Field>
        </div>
        <Field label={tr("Name", "ຊື່")}><input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder={tr("e.g. Mango Sticky Rice", "ເຊັ່ນ: ເຂົ້າໜຽວໝາກມ່ວງ")} /></Field>
        <div className="land-row">
          <Field label={tr("Price (₭)", "ລາຄາ (₭)")}><input type="number" min={0} value={v.price} onChange={(e) => setV({ ...v, price: e.target.value })} placeholder="35000" /></Field>
          <Field label={tr("Sold at", "ຂາຍຢູ່")}><OutletFilter value={v.outlet_id} onChange={(o) => setV({ ...v, outlet_id: o })} allLabel={tr("All outlets", "ທຸກຈຸດ")} /></Field>
        </div>
        <Field label={tr("Upload a photo (optional — shown on the ordering screen)", "ອັບໂຫຼດຮູບ (ບໍ່ບັງຄັບ — ສະແດງໃນໜ້າສັ່ງອາຫານ)")}>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => pick(e.target.files?.[0])} disabled={uploading} />
        </Field>
        {v.image_url && <div style={{ margin: "4px 0 10px" }}><MenuThumb url={v.image_url} size={64} /></div>}
        <button type="button" className="submit-btn" disabled={req.isPending || uploading || !v.name.trim() || !(Number(v.price) > 0)} onClick={submit}>
          {tr("Send for approval", "ສົ່ງຂໍອະນຸມັດ")}
        </button>
        <p className="hint" style={{ marginTop: 8 }}>{tr("A new menu item needs approval (HOD and GM by default) before it shows on the Table screen.", "ເມນູໃໝ່ຕ້ອງອະນຸມັດກ່ອນ (ຕາມຄ່າເລີ່ມຕົ້ນ: ຫົວໜ້າພະແນກ ແລະ GM) ຈຶ່ງຈະສະແດງໃນໜ້າໂຕະ.")}</p>
      </div>
      <div className="card">
        <h3 className="dash-h">{tr("Create new category", "ສ້າງໝວດໃໝ່")}</h3>
        <CategoryEditor />
      </div>
    </div>
  );
}

function CategoryEditor() {
  const dlg = useDialogs();
  const cats = useCategories();
  const menu = useMenu("");
  const add = useAddCategory();
  const del = useDeleteCategory();
  const [name, setName] = useState("");
  const count = (id: number) => (menu.data ?? []).filter((m) => m.category_id === id).length;
  async function create() {
    const n = name.trim();
    if (!n) return;
    if ((cats.data ?? []).some((c) => c.name.toLowerCase() === n.toLowerCase())) return dlg.error(tr(`${n} already exists`, `${n} ມີແລ້ວ`));
    try {
      await add.mutateAsync({ name: n, name_lo: "" });
      setName("");
    } catch (e) {
      dlg.error(tr("Could not create", "ສ້າງບໍ່ໄດ້"), e);
    }
  }
  async function remove(id: number, n: string) {
    try {
      await del.mutateAsync(id);
      dlg.success(tr(`${n} deleted`, `ລຶບ ${n} ແລ້ວ`));
    } catch (e) {
      dlg.error(tr("Could not delete", "ລຶບບໍ່ໄດ້"), e);
    }
  }
  return (
    <>
      <div className="land-row">
        <Field label={tr("Category name", "ຊື່ໝວດ")} grow={2}><input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} placeholder={tr("e.g. Bar Snacks", "ເຊັ່ນ: ຂອງກິນຫຼິ້ນ")} /></Field>
        <button type="button" className="mini-btn" style={{ alignSelf: "flex-end", marginBottom: 6 }} disabled={!name.trim() || add.isPending} onClick={create}>+ {tr("Create category", "ສ້າງໝວດ")}</button>
      </div>
      <div className="hint">{tr("Categories", "ໝວດທັງໝົດ")}</div>
      <div className="cat-chips">
        {(cats.data ?? []).map((c) => (
          <span key={c.id} className="cat-chip">
            {c.name} · {count(c.id)}
            <button type="button" title={tr("Delete category", "ລຶບໝວດ")} onClick={() => remove(c.id, c.name)}>✕</button>
          </span>
        ))}
      </div>
    </>
  );
}

function Categories() {
  const dlg = useDialogs();
  const { menu, items, bar } = useFiltered();
  const cats = useCategories();
  const edit = useEditMenu();
  const [pick, setPick] = useState<Record<string, number>>({});
  async function save(m: MenuItem) {
    const c = pick[m.id];
    if (!c || c === m.category_id) return;
    try {
      await edit.mutateAsync({ id: m.id, category_id: c });
      dlg.success(tr("Category saved", "ບັນທຶກໝວດແລ້ວ"));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <>
      <div className="card" style={{ marginBottom: 14 }}>
        <h3 className="dash-h">{tr("Create new category", "ສ້າງໝວດໃໝ່")}</h3>
        <CategoryEditor />
        <p className="hint">{tr("A category with items still in it can't be deleted — move those items to another category first (below).", "ໝວດທີ່ຍັງມີເມນູ ລຶບບໍ່ໄດ້ — ຍ້າຍເມນູໄປໝວດອື່ນກ່ອນ (ຂ້າງລຸ່ມ).")}</p>
      </div>
      {bar}
      <DataState loading={menu.isLoading} error={menu.error}>
        <Table head={[tr("Item", "ເມນູ"), tr("Current category", "ໝວດປັດຈຸບັນ"), tr("New category", "ໝວດໃໝ່"), ""]}>
          {items.length === 0 && <EmptyRow cols={4}>{tr("No menu items match.", "ບໍ່ມີເມນູທີ່ກົງ.")}</EmptyRow>}
          {items.map((m) => (
            <tr key={m.id}>
              <td><b>{m.name}</b></td>
              <td>{m.category}</td>
              <td>
                <select className="table-input" value={pick[m.id] ?? m.category_id} onChange={(e) => setPick({ ...pick, [m.id]: Number(e.target.value) })}>
                  {(cats.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </td>
              <td style={{ textAlign: "right" }}><button type="button" className="mini-btn" disabled={!pick[m.id] || pick[m.id] === m.category_id} onClick={() => save(m)}>{tr("Save", "ບັນທຶກ")}</button></td>
            </tr>
          ))}
        </Table>
      </DataState>
    </>
  );
}

function Names() {
  const dlg = useDialogs();
  const { menu, items, bar } = useFiltered();
  const edit = useEditMenu();
  const [names, setNames] = useState<Record<string, string>>({});
  async function save(m: MenuItem) {
    const n = (names[m.id] ?? m.name).trim();
    if (!n || n === m.name) return;
    try {
      await edit.mutateAsync({ id: m.id, name: n });
      dlg.success(tr("Name saved", "ບັນທຶກຊື່ແລ້ວ"));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <>
      {bar}
      <DataState loading={menu.isLoading} error={menu.error}>
        <Table head={[tr("Current name", "ຊື່ປັດຈຸບັນ"), tr("New name", "ຊື່ໃໝ່"), tr("Category", "ໝວດ"), ""]}>
          {items.length === 0 && <EmptyRow cols={4}>{tr("No menu items match.", "ບໍ່ມີເມນູທີ່ກົງ.")}</EmptyRow>}
          {items.map((m) => (
            <tr key={m.id}>
              <td><b>{m.name}</b></td>
              <td><input className="table-input" value={names[m.id] ?? m.name} onChange={(e) => setNames({ ...names, [m.id]: e.target.value })} onKeyDown={(e) => e.key === "Enter" && save(m)} /></td>
              <td>{m.category}</td>
              <td style={{ textAlign: "right" }}><button type="button" className="mini-btn" onClick={() => save(m)}>{tr("Save", "ບັນທຶກ")}</button></td>
            </tr>
          ))}
        </Table>
      </DataState>
    </>
  );
}

function Photos() {
  const dlg = useDialogs();
  const { menu, items, bar } = useFiltered();
  const edit = useEditMenu();
  const [busy, setBusy] = useState("");
  async function upload(m: MenuItem, f: File | undefined) {
    if (!f) return;
    setBusy(m.id);
    try {
      const url = await uploadMenuPhoto(f);
      await edit.mutateAsync({ id: m.id, image_url: url });
      dlg.success(tr("Photo saved", "ບັນທຶກຮູບແລ້ວ"));
    } catch (e) {
      dlg.error(tr("Could not upload the photo", "ອັບໂຫຼດຮູບບໍ່ໄດ້"), e);
    } finally {
      setBusy("");
    }
  }
  async function remove(m: MenuItem) {
    try {
      await edit.mutateAsync({ id: m.id, image_url: "" });
    } catch (e) {
      dlg.error(tr("Could not remove", "ລຶບບໍ່ໄດ້"), e);
    }
  }
  return (
    <>
      {bar}
      <DataState loading={menu.isLoading} error={menu.error}>
        <Table head={[tr("Item", "ເມນູ"), tr("Category", "ໝວດ"), tr("Current photo", "ຮູບປັດຈຸບັນ"), tr("Upload a new photo", "ອັບໂຫຼດຮູບໃໝ່")]}>
          {items.length === 0 && <EmptyRow cols={4}>{tr("No menu items match.", "ບໍ່ມີເມນູທີ່ກົງ.")}</EmptyRow>}
          {items.map((m) => (
            <tr key={m.id}>
              <td><b>{m.name}</b></td>
              <td>{m.category}</td>
              <td><MenuThumb url={m.image_url} size={56} /></td>
              <td>
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy === m.id} onChange={(e) => upload(m, e.target.files?.[0])} />
                {m.image_url && <button type="button" className="mini-btn danger" onClick={() => remove(m)}>✕ {tr("Remove photo", "ລຶບຮູບ")}</button>}
              </td>
            </tr>
          ))}
        </Table>
      </DataState>
      <p className="hint" style={{ marginTop: 10 }}>{tr("The photo is what servers see on the Table ordering screen — makes it quicker to pick the right dish.", "ຮູບນີ້ພະນັກງານເຫັນໃນໜ້າສັ່ງອາຫານຂອງໂຕະ — ຊ່ວຍໃຫ້ເລືອກເມນູຖືກໄວຂຶ້ນ.")}</p>
    </>
  );
}

function Addons() {
  const dlg = useDialogs();
  const list = useAddons();
  const req = useRequestAddon();
  const del = useDeleteAddon();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [outlet, setOutlet] = useState("");
  async function submit() {
    try {
      const r = await req.mutateAsync({ name: name.trim(), price: Number(price) || 0, outlet_id: outlet || null });
      dlg.success(r.status === "approved" ? tr(`${name} added`, `ເພີ່ມ ${name} ແລ້ວ`) : tr(`${name} sent for approval`, `ສົ່ງ ${name} ຂໍອະນຸມັດແລ້ວ`));
      setName("");
      setPrice("");
    } catch (e) {
      dlg.error(tr("Could not send", "ສົ່ງບໍ່ໄດ້"), e);
    }
  }
  async function remove(id: number, n: string) {
    try {
      await del.mutateAsync(id);
      dlg.success(tr(`${n} removed`, `ລຶບ ${n} ແລ້ວ`));
    } catch (e) {
      dlg.error(tr("Could not remove", "ລຶບບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="fnb-side">
      <div>
        <DataState loading={list.isLoading} error={list.error}>
          <Table head={[tr("Add-on", "ຕົວເລືອກເສີມ"), tr("Outlet", "ຈຸດຂາຍ"), tr("Price", "ລາຄາ"), ""]}>
            {(list.data ?? []).length === 0 && <EmptyRow cols={4}>{tr("No add-ons yet.", "ຍັງບໍ່ມີຕົວເລືອກເສີມ.")}</EmptyRow>}
            {(list.data ?? []).map((a) => (
              <tr key={a.id}>
                <td>➕ {a.name}</td>
                <td>{a.outlet || tr("All outlets", "ທຸກຈຸດ")}</td>
                <td className="mono">{a.price ? lak(a.price) : tr("Free", "ຟຣີ")}</td>
                <td style={{ textAlign: "right" }}><button type="button" className="mini-btn danger" onClick={() => remove(a.id, a.name)}>{tr("Remove", "ລຶບ")}</button></td>
              </tr>
            ))}
          </Table>
        </DataState>
        <p className="hint" style={{ marginTop: 10 }}>{tr("Add-ons appear as tick boxes when a server adds a note to a menu item at the till.", "ຕົວເລືອກເສີມ ຈະສະແດງເປັນຊ່ອງໝາຍ ເມື່ອພະນັກງານໃສ່ໝາຍເຫດໃຫ້ເມນູຢູ່ເຄື່ອງຂາຍ.")}</p>
      </div>
      <div className="card">
        <h3 className="dash-h">{tr("New add-on", "ຕົວເລືອກເສີມໃໝ່")}</h3>
        <Field label={tr("Add-on name", "ຊື່")}><input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("e.g. Extra cheese", "ເຊັ່ນ: ເພີ່ມຊີສ")} /></Field>
        <Field label={tr("Price (₭) — 0 if free", "ລາຄາ (₭) — 0 ຖ້າຟຣີ")}><input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
        <Field label={tr("Outlet", "ຈຸດຂາຍ")}><OutletFilter value={outlet} onChange={setOutlet} allLabel={tr("All outlets", "ທຸກຈຸດ")} /></Field>
        <button type="button" className="submit-btn" disabled={!name.trim() || req.isPending} onClick={submit}>+ {tr("Send for approval", "ສົ່ງຂໍອະນຸມັດ")}</button>
      </div>
    </div>
  );
}

function MenuList() {
  const dlg = useDialogs();
  const st = useStationOptions();
  const { menu, items, bar } = useFiltered();
  const edit = useEditMenu();
  const del = useDeleteMenu();
  const [prices, setPrices] = useState<Record<string, string>>({});
  async function patch(m: MenuItem, b: { price?: number; station?: string; available?: boolean }, msg: string) {
    try {
      await edit.mutateAsync({ id: m.id, ...b });
      dlg.success(msg);
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  async function remove(m: MenuItem) {
    if (!window.confirm(tr(`Delete ${m.name} from the menu?`, `ລຶບ ${m.name} ອອກຈາກເມນູ?`))) return;
    try {
      await del.mutateAsync(m.id);
      dlg.success(tr(`${m.name} deleted`, `ລຶບ ${m.name} ແລ້ວ`));
    } catch (e) {
      dlg.error(tr("Could not delete", "ລຶບບໍ່ໄດ້"), e);
    }
  }
  return (
    <>
      {bar}
      <DataState loading={menu.isLoading} error={menu.error}>
        <Table head={[tr("Name", "ຊື່"), tr("Category", "ໝວດ"), tr("Price (₭)", "ລາຄາ (₭)"), tr("Printer", "ເຄື່ອງພິມ"), tr("Today", "ມື້ນີ້"), ""]}>
          {items.length === 0 && <EmptyRow cols={6}>{tr("No menu items match.", "ບໍ່ມີເມນູທີ່ກົງ.")}</EmptyRow>}
          {items.map((m) => {
            const p = prices[m.id] ?? String(m.price);
            return (
              <tr key={m.id} style={!m.available ? { opacity: 0.6 } : undefined}>
                <td><b>{m.name}</b><div className="hint">{m.outlet || tr("All outlets", "ທຸກຈຸດ")}</div></td>
                <td>{m.category}</td>
                <td>
                  <input
                    className="table-input mono"
                    style={{ width: 110, textAlign: "right" }}
                    type="number"
                    min={0}
                    value={p}
                    onChange={(e) => setPrices({ ...prices, [m.id]: e.target.value })}
                    onBlur={() => Number(p) !== m.price && p !== "" && patch(m, { price: Number(p) }, tr("Price saved", "ບັນທຶກລາຄາແລ້ວ"))}
                  />
                </td>
                <td>
                  <select className="table-input" value={m.station} onChange={(e) => patch(m, { station: e.target.value }, tr("Printer saved", "ບັນທຶກເຄື່ອງພິມແລ້ວ"))}>
                    {st.forOutlet(m.outlet_id).map((s) => <option key={s} value={s}>{st.label(s)}</option>)}
                  </select>
                </td>
                <td>
                  {m.stopped ? <Tag kind="low">{tr("Out of order", "ໝົດ")}</Tag> : m.available ? <Tag kind="ok">{tr("Available", "ມີ")}</Tag> : <Tag kind="muted">{tr("Hidden", "ເຊື່ອງ")}</Tag>}
                  {m.on_open_table && <div className="hint">{tr("On an open table", "ຢູ່ໃນໂຕະທີ່ເປີດ")}</div>}
                </td>
                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  <button type="button" className="mini-btn" onClick={() => patch(m, { available: !m.available }, m.available ? tr("Hidden from the tills", "ເຊື່ອງຈາກເຄື່ອງຂາຍແລ້ວ") : tr("Back on the menu", "ກັບມາໃນເມນູແລ້ວ"))}>
                    {m.available ? tr("Hide", "ເຊື່ອງ") : tr("Show", "ສະແດງ")}
                  </button>
                  <button type="button" className="mini-btn danger" disabled={m.on_open_table} title={m.on_open_table ? tr("It is on an open table — close that bill first", "ຢູ່ໃນໂຕະທີ່ເປີດ — ປິດບິນກ່ອນ") : ""} onClick={() => remove(m)}>
                    {tr("Delete", "ລຶບ")}
                  </button>
                </td>
              </tr>
            );
          })}
        </Table>
      </DataState>
      <p className="hint" style={{ marginTop: 10 }}>{tr("Price, printer, category, name and photo edits save at once and don't need approval. A dish that has been sold before is kept in the sales history when you delete it.", "ການແກ້ລາຄາ, ເຄື່ອງພິມ, ໝວດ, ຊື່ ແລະ ຮູບ ບັນທຶກທັນທີ ບໍ່ຕ້ອງອະນຸມັດ. ເມນູທີ່ເຄີຍຂາຍແລ້ວ ຍັງຢູ່ໃນປະຫວັດການຂາຍ ເຖິງຈະລຶບ.")}</p>
    </>
  );
}

function Status() {
  const [all, setAll] = useState(true);
  const reqs = useOtherRequests("fnb", all);
  const rows = (reqs.data ?? []).filter((r) => r.type === "new_menu_item" || r.type === "new_menu_addon" || r.type === "recipe_change");
  return (
    <>
      <div className="land-row">
        <label className="check-row"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> {tr("Show decided requests too", "ສະແດງລາຍການທີ່ຕັດສິນແລ້ວນຳ")}</label>
      </div>
      <DataState loading={reqs.isLoading} error={reqs.error}>
        <RequestsTable rows={rows} />
      </DataState>
      <p className="hint" style={{ marginTop: 10 }}>{tr("Every new menu item, add-on or recipe change you submit shows here with its status and who still needs to sign. Category, name, price, printer and photo edits save instantly, so they're not listed.", "ທຸກເມນູໃໝ່, ຕົວເລືອກເສີມ ຫຼື ການປ່ຽນສູດ ທີ່ສົ່ງ ຈະສະແດງຢູ່ນີ້ ພ້ອມສະຖານະ ແລະ ຜູ້ທີ່ຍັງຕ້ອງເຊັນ. ການແກ້ໝວດ, ຊື່, ລາຄາ, ເຄື່ອງພິມ ແລະ ຮູບ ບັນທຶກທັນທີ ຈຶ່ງບໍ່ຢູ່ໃນນີ້.")}</p>
    </>
  );
}
