"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table, Tag, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { roleLabel } from "@/features/hr/utils";
import {
  useAddDepartment, useAddOutlet, useAddPrinter, useAddStation, useRemovePrinter, useRemoveStation, useSetCategoryOutlets, useSetHOD, useSetStockAccess, useSetup,
  useUpdatePrinter, type Setup, type SetupPrinter,
} from "@/features/admin/api";
import { ReadinessCard } from "@/features/admin/Readiness";

/** v249 Outlets & departments: the single lists every part of Yorsys reads from — add once, it shows everywhere. */
export default function AdminSetup() {
  const s = useSetup();
  return (
    <div className="subview">
      <Lede>{tr("The lists every part of Yorsys reads from — outlets, departments, printers, product categories, the Purchasing team, each department's Head of Department and who may see which outlet's stock. Add here once and it shows up everywhere.", "ລາຍການທີ່ທຸກສ່ວນຂອງ Yorsys ໃຊ້ຮ່ວມກັນ — ຈຸດຂາຍ, ພະແນກ, ເຄື່ອງພິມ, ໝວດສິນຄ້າ, ທີມຈັດຊື້, ຫົວໜ້າພະແນກ ແລະ ໃຜເບິ່ງສະຕັອກຈຸດໃດໄດ້. ເພີ່ມບ່ອນດຽວ ສະແດງທຸກບ່ອນ.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        {s.data && (
          <div className="admin-grid">
            <ReadinessCard />
            <Outlets s={s.data} />
            <Departments s={s.data} />
            <Printers s={s.data} />
            <Stations s={s.data} />
            <PurchasingTeam s={s.data} />
            <Categories s={s.data} />
            <HODs s={s.data} />
            <StockAccess s={s.data} />
          </div>
        )}
      </DataState>
    </div>
  );
}

function Card({ title, sub, wide, children }: { title: string; sub: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`card${wide ? " admin-wide" : ""}`}>
      <h3 className="dash-h">{title}</h3>
      <p className="hint" style={{ marginTop: -6 }}>{sub}</p>
      {children}
    </div>
  );
}

function useRun() {
  const dlg = useDialogs();
  return async (fn: () => Promise<unknown>, ok?: string) => {
    try {
      await fn();
      if (ok) dlg.success(tr("Saved", "ບັນທຶກແລ້ວ"), ok);
      return true;
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
      return false;
    }
  };
}

function Outlets({ s }: { s: Setup }) {
  const add = useAddOutlet();
  const run = useRun();
  const [name, setName] = useState("");
  const [prop, setProp] = useState(s.properties[0]?.id ?? "");
  const [dept, setDept] = useState("F&B");
  const [from, setFrom] = useState("");
  const [copy, setCopy] = useState({ menu: true, tables: true, settings: true });
  const dlg = useDialogs();
  const save = async () => {
    let r: Awaited<ReturnType<typeof add.mutateAsync>> | undefined;
    const ok = await run(async () => {
      r = await add.mutateAsync({ name, property_id: prop, department: dept, ...(from ? { copy_from: from, copy } : {}) });
    });
    if (!ok) return;
    const c = (r as { copied?: { items: number; stations: number; tables: number } } | undefined)?.copied;
    dlg.success(tr("Outlet added", "ເພີ່ມຈຸດຂາຍແລ້ວ"), from && c
      ? tr(`${name}: copied ${c.items} menu item(s), ${c.stations} station(s), ${c.tables} table(s). Printers are not copied — add them below.`,
          `${name}: ສຳເນົາເມນູ ${c.items} ລາຍການ, ສະຖານີ ${c.stations}, ໂຕະ ${c.tables}. ເຄື່ອງພິມບໍ່ໄດ້ສຳເນົາ — ເພີ່ມຢູ່ລຸ່ມນີ້.`)
      : name);
    setName("");
    setFrom("");
  };
  return (
    <Card title={tr("Outlets", "ຈຸດຂາຍ")} sub={tr("Used in Product creation, Receive goods, Stock level, the tills…", "ໃຊ້ໃນການສ້າງສິນຄ້າ, ຮັບສິນຄ້າ, ລະດັບສະຕັອກ, ເຄື່ອງຂາຍ…")}>
      <Table head={[tr("Outlet", "ຈຸດຂາຍ"), tr("Property", "ຣີສອດ"), tr("Area", "ພາກສ່ວນ")]}>
        {s.outlets.length === 0 && <EmptyRow cols={3}>{tr("No outlet yet.", "ຍັງບໍ່ມີຈຸດຂາຍ.")}</EmptyRow>}
        {s.outlets.map((o) => <tr key={o.id}><td>{o.name}</td><td>{o.property}</td><td>{o.department}</td></tr>)}
      </Table>
      <div className="land-row admin-add">
        <Field label={tr("New outlet name", "ຊື່ຈຸດຂາຍໃໝ່")} grow={2}><input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("e.g. Pool Bar", "ເຊັ່ນ ບາສະລອຍນ້ຳ")} /></Field>
        <Field label={tr("Property", "ຣີສອດ")}>
          <select value={prop} onChange={(e) => setProp(e.target.value)}>{s.properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        </Field>
        <Field label={tr("Area", "ພາກສ່ວນ")}>
          <select value={dept} onChange={(e) => setDept(e.target.value)}>{["F&B", "Retail", "Activities", "Front Office", "Store"].map((d) => <option key={d}>{d}</option>)}</select>
        </Field>
        <Field label={tr("Set up like", "ຕັ້ງຄືກັບຈຸດຂາຍ")}>
          <select value={from} onChange={(e) => setFrom(e.target.value)}>
            <option value="">{tr("— start empty —", "— ເລີ່ມຈາກຫວ່າງ —")}</option>
            {s.outlets.map((o) => <option key={o.id} value={o.id}>{o.name} · {o.property}</option>)}
          </select>
        </Field>
        <button type="button" className="mini-btn primary" disabled={!name.trim() || !prop || add.isPending} onClick={save}>+ {tr("Add outlet", "ເພີ່ມຈຸດຂາຍ")}</button>
      </div>
      {from && (
        <div className="check-list" style={{ marginTop: 4 }}>
          {([["menu", tr("Its own menu items, add-ons, recipes and kitchen stations", "ເມນູຂອງມັນ, ຕົວເລືອກເສີມ, ສູດ ແລະ ສະຖານີຄົວ")], ["tables", tr("Tables", "ໂຕະ")], ["settings", tr("Category ticks, VAT and service charge", "ໝວດສິນຄ້າທີ່ tick, VAT ແລະ ຄ່າບໍລິການ")]] as const).map(([k, l]) => (
            <label key={k} className="check-label" style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}>
              <input type="checkbox" checked={copy[k]} onChange={(e) => setCopy({ ...copy, [k]: e.target.checked })} style={{ width: "auto" }} /> {l}
            </label>
          ))}
          <p className="hint" style={{ width: "100%" }}>{tr("Printers and tills are not copied (another place, other IP addresses). Items shared by every outlet are already there.", "ເຄື່ອງພິມ ແລະ ເຄື່ອງຂາຍ ບໍ່ສຳເນົາ (ຄົນລະບ່ອນ, IP ຕ່າງກັນ). ເມນູທີ່ໃຊ້ຮ່ວມທຸກຈຸດຂາຍ ມີຢູ່ແລ້ວ.")}</p>
        </div>
      )}
    </Card>
  );
}

function Departments({ s }: { s: Setup }) {
  const add = useAddDepartment();
  const run = useRun();
  const [name, setName] = useState("");
  return (
    <Card title={tr("Departments", "ພະແນກ")} sub={tr("Used by HR, payroll costs and cost entry", "ໃຊ້ໃນ HR, ຕົ້ນທຶນເງິນເດືອນ ແລະ ການບັນທຶກຕົ້ນທຶນ")}>
      <Table head={[tr("Department", "ພະແນກ"), tr("Staff", "ພະນັກງານ")]}>
        {s.departments.map((d) => <tr key={d.id}><td>{d.name}</td><td className="mono">{d.staff}</td></tr>)}
      </Table>
      <div className="land-row admin-add">
        <Field label={tr("New department name", "ຊື່ພະແນກໃໝ່")} grow={2}><input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("e.g. Spa", "ເຊັ່ນ ສະປາ")} /></Field>
        <button type="button" className="mini-btn primary" disabled={!name.trim() || add.isPending}
          onClick={async () => (await run(() => add.mutateAsync({ name }), name)) && setName("")}>+ {tr("Add department", "ເພີ່ມພະແນກ")}</button>
      </div>
      <p className="hint">{tr("New departments start on HR's default work rules — HR can change them in Work rules.", "ພະແນກໃໝ່ໃຊ້ກົດການເຮັດວຽກເລີ່ມຕົ້ນຂອງ HR — HR ປ່ຽນໄດ້ໃນໜ້າກົດການເຮັດວຽກ.")}</p>
    </Card>
  );
}

/** how long ago, short ("3 min", "2 h") */
function ago(iso: string | null, now: number) {
  if (!iso) return "";
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  return m < 60 ? tr(`${m} min ago`, `${m} ນາທີກ່ອນ`) : tr(`${Math.round(m / 60)} h ago`, `${Math.round(m / 60)} ຊົ່ວໂມງກ່ອນ`);
}

const stationsFor = (s: Setup, outlet: string | null) => s.stations.filter((x) => !x.outlet_id || x.outlet_id === outlet);
const printsLabel = (s: Setup, u: string) => (u === "receipt" ? tr("Receipts", "ໃບບິນ") : (() => {
  const st = s.stations.find((x) => x.code === u);
  return st ? tr(st.name, st.name_lo || st.name) : u;
})());

/** a printer's health as the outlet's tills report it (every minute) */
function Health({ p, now }: { p: SetupPrinter; now: number }) {
  const stale = !p.health_at || now - new Date(p.health_at).getTime() > 5 * 60000;
  if (!p.health) return <Tag kind="muted">{tr("Not checked yet", "ຍັງບໍ່ໄດ້ກວດ")}</Tag>;
  if (stale) return <span title={p.health_msg}><Tag kind="muted">{tr("No report", "ບໍ່ມີລາຍງານ")}</Tag> <span className="hint">{ago(p.health_at, now)}</span></span>;
  return p.health === "ok"
    ? <Tag kind="ok">● {tr("Ready", "ພ້ອມ")}</Tag>
    : <span title={p.health_msg}><Tag kind="low">● {tr("Not answering", "ບໍ່ຕອບ")}</Tag><div className="hint">{p.health_msg}</div></span>;
}

function Printers({ s }: { s: Setup }) {
  const del = useRemovePrinter();
  const run = useRun();
  const [edit, setEdit] = useState<SetupPrinter | "new" | null>(null);
  const byId = (id: number | null) => s.printers.find((x) => x.id === id);
  const [now] = useState(() => Date.now()); // the setup list refetches; "now" is when this card opened
  const stuck = s.tills.filter((t) => t.print_failed > 0 && t.print_at && now - new Date(t.print_at).getTime() < 10 * 60000);
  return (
    <>
    <Card wide title={tr("Printers", "ເຄື່ອງພິມ")} sub={tr(
      "Each outlet's printers. The outlet's tills (Yorsys Desktop and the Android app) download them, print on the shop's network, retry a ticket that didn't print and check every printer each minute — a printer that stays down sends a notification to the managers.",
      "ເຄື່ອງພິມຂອງແຕ່ລະຈຸດຂາຍ. ເຄື່ອງຂາຍຂອງຈຸດນັ້ນ (Yorsys Desktop ແລະ ແອັບ Android) ດາວໂຫຼດໄປໃຊ້ເອງ, ພິມຜ່ານເຄືອຂ່າຍໃນຮ້ານ, ພິມຄືນເອງເມື່ອບິນບໍ່ອອກ ແລະ ກວດເຄື່ອງພິມທຸກນາທີ — ເຄື່ອງພິມທີ່ດັບຢູ່ ຈະແຈ້ງເຕືອນເຂົ້າໂທລະສັບຜູ້ຈັດການ.")}>
      {stuck.length > 0 && (
        <div className="notice-bad" style={{ marginBottom: 10 }}>
          🖨 {stuck.map((t) => tr(`${t.name}: ${t.print_failed} slip(s) not printed`, `${t.name}: ${t.print_failed} ໃບ ຍັງພິມບໍ່ອອກ`)).join(" · ")}
        </div>
      )}
      <Table head={[tr("Printer", "ເຄື່ອງພິມ"), tr("Outlet", "ຈຸດຂາຍ"), tr("Prints", "ພິມ"), tr("Status", "ສະຖານະ"), ""]}>
        {s.printers.length === 0 && <EmptyRow cols={5}>{tr("No printer yet.", "ຍັງບໍ່ມີເຄື່ອງພິມ.")}</EmptyRow>}
        {s.printers.map((p) => (
          <tr key={p.id}>
            <td><b>{p.name}</b><div className="hint mono">{p.ip}:{p.port} · {p.paper} mm</div></td>
            <td>{p.outlet || "—"}{p.device && <div className="hint">{tr("Only till", "ສະເພາະເຄື່ອງ")} {p.device}</div>}</td>
            <td>
              {p.uses.map((u) => printsLabel(s, u)).join(", ")}
              <div className="hint">
                {[p.copies > 1 && tr(`${p.copies} copies`, `${p.copies} ສຳເນົາ`), p.drawer && tr("cash drawer", "ລິ້ນຊັກເງິນ"),
                  p.backup_id && byId(p.backup_id) && tr(`backup: ${byId(p.backup_id)!.name}`, `ສຳຮອງ: ${byId(p.backup_id)!.name}`)].filter(Boolean).join(" · ")}
              </div>
            </td>
            <td><Health p={p} now={now} /></td>
            <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
              <button type="button" className="mini-btn" onClick={() => setEdit(p)}>{tr("Edit", "ແກ້ໄຂ")}</button>{" "}
              <button type="button" className="mini-btn danger" onClick={() => window.confirm(tr(`Remove ${p.name}?`, `ລຶບ ${p.name}?`)) && run(() => del.mutateAsync(p.id))}>{tr("Remove", "ລຶບ")}</button>
            </td>
          </tr>
        ))}
      </Table>
      <div className="land-row admin-add">
        <button type="button" className="mini-btn primary" disabled={!s.outlets.length} onClick={() => setEdit("new")}>+ {tr("Add printer", "ເພີ່ມເຄື່ອງພິມ")}</button>
      </div>
      <p className="hint">{tr(
        "A till can still set its own printer (e.g. a USB receipt printer) in its Computer settings — that one is used first. A phone or a till set to “print through the hub” sends its slips to the outlet's hub computer, which prints them.",
        "ເຄື່ອງຂາຍຍັງຕັ້ງເຄື່ອງພິມຂອງຕົນເອງໄດ້ (ເຊັ່ນ ເຄື່ອງພິມໃບບິນ USB) ໃນ ຕັ້ງຄ່າເຄື່ອງ — ເຄື່ອງພິມນັ້ນຈະຖືກໃຊ້ກ່ອນ. ມືຖື ຫຼື ເຄື່ອງທີ່ຕັ້ງ “ພິມຜ່ານ hub” ຈະສົ່ງບິນໃຫ້ຄອມ hub ຂອງຈຸດຂາຍເປັນຜູ້ພິມ.")}</p>
    </Card>
    {/* outside the card: its glass blur would trap the fixed overlay */}
      <Modal wide open={!!edit} onClose={() => setEdit(null)} title={edit === "new" ? tr("New printer", "ເພີ່ມເຄື່ອງພິມ") : tr("Edit printer", "ແກ້ໄຂເຄື່ອງພິມ")}>
        {edit && <PrinterForm s={s} p={edit === "new" ? null : edit} onDone={() => setEdit(null)} />}
      </Modal>
    </>
  );
}

function PrinterForm({ s, p, onDone }: { s: Setup; p: SetupPrinter | null; onDone: () => void }) {
  const add = useAddPrinter();
  const upd = useUpdatePrinter();
  const run = useRun();
  const [name, setName] = useState(p?.name ?? "");
  const [outlet, setOutlet] = useState(p?.outlet_id ?? s.outlets[0]?.id ?? "");
  const [device, setDevice] = useState(p?.device_id ?? "");
  const [ip, setIp] = useState(p?.ip ?? "");
  const [port, setPort] = useState(String(p?.port ?? 9100));
  const [paper, setPaper] = useState(p?.paper ?? 80);
  const [copies, setCopies] = useState(String(p?.copies ?? 1));
  const [uses, setUses] = useState<string[]>(p?.uses ?? []);
  const [drawer, setDrawer] = useState(p?.drawer ?? false);
  const [backup, setBackup] = useState(p?.backup_id ? String(p.backup_id) : "");
  const tills = s.tills.filter((t) => t.outlet_id === outlet && t.kind !== "kds");
  const stations = stationsFor(s, outlet);
  const backups = s.printers.filter((x) => x.outlet_id === outlet && x.id !== p?.id);
  const lanOk = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)\d{1,3}\.\d{1,3}(\.\d{1,3})?$/.test(ip.trim()) && ip.trim().split(".").length === 4;
  const ok = name.trim() && outlet && lanOk && uses.length > 0 && Number(port) >= 1 && Number(port) <= 65535;
  const toggle = (u: string) => setUses((l) => (l.includes(u) ? l.filter((x) => x !== u) : [...l, u]));
  async function save() {
    const body = {
      name: name.trim(), ip: ip.trim(), port: Number(port) || 9100, paper, uses: uses.filter((u) => u === "receipt" || stations.some((x) => x.code === u)),
      drawer: drawer && uses.includes("receipt"), copies: Math.min(5, Math.max(1, Number(copies) || 1)), backup_id: backup ? Number(backup) : null,
      outlet_id: outlet, device_id: device || null,
    };
    if (await run(() => (p ? upd.mutateAsync({ id: p.id, ...body }) : add.mutateAsync(body)), body.name)) onDone();
  }
  return (
    <div className="modal-form">
      <div className="land-row">
        <Field label={tr("Printer name", "ຊື່ເຄື່ອງພິມ")}><input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("e.g. Pool Bar Printer", "ເຊັ່ນ ເຄື່ອງພິມບາສະລອຍນ້ຳ")} autoFocus={!p} /></Field>
        <Field label={tr("Outlet", "ຈຸດຂາຍ")}>
          <select value={outlet} onChange={(e) => { setOutlet(e.target.value); setDevice(""); setBackup(""); }}>
            {s.outlets.map((o) => <option key={o.id} value={o.id}>{o.name}{o.property ? ` · ${o.property}` : ""}</option>)}
          </select>
        </Field>
        <Field label={tr("Used by", "ໃຊ້ໂດຍ")} hint={tr("A till's own receipt printer, or shared by every till of the outlet", "ເຄື່ອງພິມໃບບິນຂອງເຄື່ອງໃດໜຶ່ງ ຫຼື ໃຊ້ຮ່ວມທຸກເຄື່ອງຂອງຈຸດຂາຍ")}>
          <select value={device} onChange={(e) => setDevice(e.target.value)}>
            <option value="">{tr("Every till of the outlet", "ທຸກເຄື່ອງຂອງຈຸດຂາຍ")}</option>
            {tills.map((t) => <option key={t.id} value={t.id}>{t.name}{t.code ? ` (${t.code})` : ""}</option>)}
          </select>
        </Field>
      </div>
      <div className="land-row">
        <Field label={tr("IP address", "ທີ່ຢູ່ IP")} hint={ip && !lanOk ? tr("The printer's address on the shop network, e.g. 192.168.1.50", "ທີ່ຢູ່ຂອງເຄື່ອງພິມໃນເຄືອຂ່າຍຮ້ານ ເຊັ່ນ 192.168.1.50") : undefined}>
          <input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="192.168.1.50" inputMode="decimal" />
        </Field>
        <Field label={tr("Port", "ພອດ")}><input value={port} onChange={(e) => setPort(e.target.value.replace(/\D/g, ""))} inputMode="numeric" /></Field>
        <Field label={tr("Paper", "ເຈ້ຍ")}>
          <select value={paper} onChange={(e) => setPaper(Number(e.target.value))}><option value={80}>80 mm</option><option value={58}>58 mm</option></select>
        </Field>
        <Field label={tr("Copies", "ສຳເນົາ")}>
          <select value={copies} onChange={(e) => setCopies(e.target.value)}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select>
        </Field>
      </div>
      <Field label={tr("Prints", "ພິມຫຍັງ")} hint={tr("A station's tickets print on every printer ticked for it. Add stations (e.g. Pool bar, Bakery) in the Stations card.", "ບິນຂອງສະຖານີໃດ ຈະພິມອອກທຸກເຄື່ອງທີ່ໝາຍສະຖານີນັ້ນ. ເພີ່ມສະຖານີ (ເຊັ່ນ ບາສະລອຍນ້ຳ, ເບເກີຣີ) ໃນກ່ອງ ສະຖານີຄົວ.")}>
        <div className="check-list">
          <label className="check-label"><input type="checkbox" checked={uses.includes("receipt")} onChange={() => toggle("receipt")} /> {tr("Receipts", "ໃບບິນ")}</label>
          {stations.map((st) => (
            <label key={st.code} className="check-label"><input type="checkbox" checked={uses.includes(st.code)} onChange={() => toggle(st.code)} /> {tr(st.name, st.name_lo || st.name)}</label>
          ))}
        </div>
      </Field>
      <div className="land-row">
        {uses.includes("receipt") && (
          <label className="check-row"><input type="checkbox" checked={drawer} onChange={(e) => setDrawer(e.target.checked)} /> {tr("Cash drawer is plugged into this printer", "ລິ້ນຊັກເງິນຕໍ່ກັບເຄື່ອງພິມນີ້")}</label>
        )}
        <Field label={tr("Backup printer", "ເຄື່ອງພິມສຳຮອງ")} hint={tr("Prints instead when this one is off", "ພິມແທນເມື່ອເຄື່ອງນີ້ດັບ")}>
          <select value={backup} onChange={(e) => setBackup(e.target.value)}>
            <option value="">—</option>
            {backups.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
      </div>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>{tr("Cancel", "ຍົກເລີກ")}</button>
        <button type="button" className="submit-btn" disabled={!ok || add.isPending || upd.isPending} onClick={save}>{tr("Save", "ບັນທຶກ")}</button>
      </div>
    </div>
  );
}

function Stations({ s }: { s: Setup }) {
  const add = useAddStation();
  const del = useRemoveStation();
  const run = useRun();
  const [name, setName] = useState("");
  const [outlet, setOutlet] = useState("");
  const custom = s.stations.filter((x) => x.id);
  const outletName = (id: string | null) => (id ? s.outlets.find((o) => o.id === id)?.name ?? "—" : tr("Every outlet", "ທຸກຈຸດຂາຍ"));
  return (
    <Card title={tr("Kitchen stations", "ສະຖານີຄົວ")} sub={tr("Where a menu item's ticket goes — hot kitchen, cold kitchen and bar are always there", "ບິນຂອງເມນູແຕ່ລະລາຍການໄປໃສ — ຄົວຮ້ອນ, ຄົວເຢັນ ແລະ ບາ ມີສະເໝີ")}>
      <Table head={[tr("Station", "ສະຖານີ"), tr("Outlet", "ຈຸດຂາຍ"), ""]}>
        {s.stations.filter((x) => !x.id).map((x) => (
          <tr key={x.code}><td>{tr(x.name, x.name_lo)}</td><td className="c-soft">{tr("Every outlet", "ທຸກຈຸດຂາຍ")}</td><td /></tr>
        ))}
        {custom.map((x) => (
          <tr key={x.code}>
            <td><b>{x.name}</b></td>
            <td>{outletName(x.outlet_id)}</td>
            <td style={{ textAlign: "right" }}>
              <button type="button" className="mini-btn danger" onClick={() => window.confirm(tr(`Remove ${x.name}?`, `ລຶບ ${x.name}?`)) && run(() => del.mutateAsync(x.id!))}>{tr("Remove", "ລຶບ")}</button>
            </td>
          </tr>
        ))}
      </Table>
      <div className="land-row admin-add">
        <Field label={tr("New station", "ສະຖານີໃໝ່")}><input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("e.g. Pool bar", "ເຊັ່ນ ບາສະລອຍນ້ຳ")} /></Field>
        <Field label={tr("Outlet", "ຈຸດຂາຍ")}>
          <select value={outlet} onChange={(e) => setOutlet(e.target.value)}>
            <option value="">{tr("Every outlet", "ທຸກຈຸດຂາຍ")}</option>
            {s.outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </Field>
        <button type="button" className="mini-btn primary" disabled={!name.trim() || add.isPending}
          onClick={async () => (await run(() => add.mutateAsync({ name: name.trim(), outlet_id: outlet || null }), name)) && setName("")}>+ {tr("Add station", "ເພີ່ມສະຖານີ")}</button>
      </div>
    </Card>
  );
}

function PurchasingTeam({ s }: { s: Setup }) {
  return (
    <Card title={tr("Purchasing team", "ທີມຈັດຊື້")} sub={tr("Who Inventory can assign a procurement plan to — every active Purchasing login", "ຄົນທີ່ສາງມອບແຜນຈັດຊື້ໃຫ້ໄດ້ — ທຸກບັນຊີຈັດຊື້ທີ່ໃຊ້ງານ")}>
      <Table head={[tr("Name", "ຊື່"), tr("Username", "ຊື່ຜູ້ໃຊ້")]}>
        {s.purchasing.length === 0 && <EmptyRow cols={2}>{tr("No Purchasing login yet.", "ຍັງບໍ່ມີບັນຊີຈັດຊື້.")}</EmptyRow>}
        {s.purchasing.map((p) => <tr key={p.id}><td>{p.name}</td><td className="mono">{p.username}</td></tr>)}
      </Table>
      <p className="hint"><Link href="/admin/accounts">{tr("Add someone: create a login with the Purchasing role in Staff accounts →", "ເພີ່ມຄົນ: ສ້າງບັນຊີບົດບາດຈັດຊື້ ໃນບັນຊີພະນັກງານ →")}</Link></p>
    </Card>
  );
}

/** a tick-box matrix: rows × outlets; "every" = an empty list means all outlets */
function OutletMatrix({ s, rows, every, onChange }: {
  s: Setup; rows: { key: string; label: ReactNode; on: string[] }[]; every: boolean; onChange: (key: string, outlets: string[]) => void;
}) {
  const all = s.outlets.map((o) => o.id);
  return (
    <div className="table-scroll">
      <Table head={["", ...s.outlets.map((o) => o.name)]}>
        {rows.map((r) => {
          const eff = every && r.on.length === 0 ? all : r.on;
          return (
            <tr key={r.key}>
              <td><b>{r.label}</b></td>
              {s.outlets.map((o) => (
                <td key={o.id} style={{ textAlign: "center" }}>
                  <input type="checkbox" aria-label={`${r.key} ${o.name}`} checked={eff.includes(o.id)}
                    onChange={(e) => {
                      const next = e.target.checked ? [...eff, o.id] : eff.filter((x) => x !== o.id);
                      onChange(r.key, every && next.length === all.length ? [] : next);
                    }} />
                </td>
              ))}
            </tr>
          );
        })}
      </Table>
    </div>
  );
}

function Categories({ s }: { s: Setup }) {
  const set = useSetCategoryOutlets();
  const run = useRun();
  return (
    <Card wide title={tr("Product categories", "ໝວດສິນຄ້າ")} sub={tr("Tick which outlets each category is sold in", "tick ຈຸດຂາຍທີ່ແຕ່ລະໝວດຂາຍ")}>
      <OutletMatrix s={s} every rows={s.categories.map((c) => ({ key: String(c.id), label: c.name, on: c.outlets }))}
        onChange={(k, outlets) => {
          if (outlets.length === 0 && s.categories.find((c) => String(c.id) === k)?.outlets.length === 0) return;
          run(() => set.mutateAsync({ id: Number(k), outlets }));
        }} />
    </Card>
  );
}

function HODs({ s }: { s: Setup }) {
  const set = useSetHOD();
  const run = useRun();
  return (
    <Card wide title={tr("Head of Department (HOD)", "ຫົວໜ້າພະແນກ (HOD)")} sub={tr("Who the “HOD” signer in Approval settings is, for each department — the everyday approver before it goes to GM / COO / CEO", "“HOD” ໃນການຕັ້ງຄ່າອະນຸມັດ ແມ່ນໃຜ ສຳລັບແຕ່ລະພະແນກ — ຜູ້ອະນຸມັດປະຈຳວັນ ກ່ອນຮອດ GM / COO / CEO")}>
      <Table head={[tr("Department", "ພະແນກ"), tr("Head of Department", "ຫົວໜ້າພະແນກ")]}>
        {s.departments.map((d) => (
          <tr key={d.id}>
            <td><b>{d.name}</b></td>
            <td>
              <select className="inline-input" value={d.hod} onChange={(e) => run(() => set.mutateAsync({ id: d.id, role: e.target.value }), tr(`HOD of ${d.name}: ${e.target.value ? roleLabel(e.target.value) : "not set"}`, `ຫົວໜ້າ ${d.name}: ${e.target.value ? roleLabel(e.target.value) : "ບໍ່ໄດ້ຕັ້ງ"}`))}>
                <option value="">{tr("— not set —", "— ບໍ່ໄດ້ຕັ້ງ —")}</option>
                {s.hod_roles.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
              </select>
            </td>
          </tr>
        ))}
      </Table>
      <p className="hint">{tr("A request from someone in a department is signed as HOD by that department's HOD. Without one, F&B requests go to the F&B Manager.", "ຄຳຂໍຈາກຄົນໃນພະແນກໃດ ຫົວໜ້າພະແນກນັ້ນເຊັນແທນ HOD. ຖ້າບໍ່ໄດ້ຕັ້ງ ຄຳຂໍ F&B ໄປຫາຜູ້ຈັດການ F&B.")}</p>
    </Card>
  );
}

function StockAccess({ s }: { s: Setup }) {
  const set = useSetStockAccess();
  const run = useRun();
  return (
    <Card wide title={tr("Stock visibility by role", "ການເບິ່ງສະຕັອກຕາມບົດບາດ")} sub={tr("Which outlets' stock each role can open. Nothing ticked = no stock pages; one tick shows Stock level and Stock count, limited to the ticked outlets. Inventory always sees everything.", "ບົດບາດໃດເບິ່ງສະຕັອກຈຸດໃດໄດ້. ບໍ່ tick = ບໍ່ມີໜ້າສະຕັອກ; tick ຢ່າງໜ້ອຍ 1 ຈະເຫັນລະດັບສະຕັອກ ແລະ ນັບສະຕັອກ ສະເພາະຈຸດທີ່ tick. ສາງເຫັນທັງໝົດສະເໝີ.")}>
      <OutletMatrix s={s} every={false} rows={s.stock_roles.map((r) => ({ key: r, label: roleLabel(r), on: s.stock[r] ?? [] }))}
        onChange={(role, outlets) => run(() => set.mutateAsync({ role, outlets }))} />
    </Card>
  );
}
