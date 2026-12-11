"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { DataState, EmptyRow, Field, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { roleLabel } from "@/features/hr/utils";
import {
  useAddDepartment, useAddOutlet, useAddPrinter, useRemovePrinter, useSetCategoryOutlets, useSetHOD, useSetStockAccess, useSetup,
  type Setup,
} from "@/features/admin/api";

/** v249 Outlets & departments: the single lists every part of Yorsys reads from — add once, it shows everywhere. */
export default function AdminSetup() {
  const s = useSetup();
  return (
    <div className="subview">
      <Lede>{tr("The lists every part of Yorsys reads from — outlets, departments, printers, product categories, the Purchasing team, each department's Head of Department and who may see which outlet's stock. Add here once and it shows up everywhere.", "ລາຍການທີ່ທຸກສ່ວນຂອງ Yorsys ໃຊ້ຮ່ວມກັນ — ຈຸດຂາຍ, ພະແນກ, ເຄື່ອງພິມ, ໝວດສິນຄ້າ, ທີມຈັດຊື້, ຫົວໜ້າພະແນກ ແລະ ໃຜເບິ່ງສະຕັອກຈຸດໃດໄດ້. ເພີ່ມບ່ອນດຽວ ສະແດງທຸກບ່ອນ.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        {s.data && (
          <div className="admin-grid">
            <Outlets s={s.data} />
            <Departments s={s.data} />
            <Printers s={s.data} />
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
        <button type="button" className="mini-btn primary" disabled={!name.trim() || !prop || add.isPending}
          onClick={async () => (await run(() => add.mutateAsync({ name, property_id: prop, department: dept }), name)) && setName("")}>+ {tr("Add outlet", "ເພີ່ມຈຸດຂາຍ")}</button>
      </div>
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

function Printers({ s }: { s: Setup }) {
  const add = useAddPrinter();
  const del = useRemovePrinter();
  const run = useRun();
  const [name, setName] = useState("");
  const [ip, setIp] = useState("");
  const [type, setType] = useState("kitchen");
  const [outlet, setOutlet] = useState("");
  const typeLabel = (t: string) => ({ kitchen: tr("Kitchen", "ຄົວ"), bar: tr("Bar", "ບາ"), receipt: tr("Receipt", "ໃບບິນ") })[t] ?? t;
  return (
    <Card title={tr("Printers", "ເຄື່ອງພິມ")} sub={tr("Where kitchen and bar tickets and receipts print", "ບ່ອນພິມບິນຄົວ, ບາ ແລະ ໃບບິນ")}>
      <Table head={[tr("Printer", "ເຄື່ອງພິມ"), tr("Type", "ປະເພດ"), tr("Outlet", "ຈຸດຂາຍ"), ""]}>
        {s.printers.length === 0 && <EmptyRow cols={4}>{tr("No printer yet.", "ຍັງບໍ່ມີເຄື່ອງພິມ.")}</EmptyRow>}
        {s.printers.map((p) => (
          <tr key={p.id}>
            <td>{p.name}{p.ip && <span className="c-soft mono"> · {p.ip}</span>}</td>
            <td>{typeLabel(p.type)}</td>
            <td>{p.outlet || "—"}</td>
            <td style={{ textAlign: "right" }}>
              <button type="button" className="mini-btn danger" onClick={() => window.confirm(tr(`Remove ${p.name}?`, `ລຶບ ${p.name}?`)) && run(() => del.mutateAsync(p.id))}>{tr("Remove", "ລຶບ")}</button>
            </td>
          </tr>
        ))}
      </Table>
      <div className="land-row admin-add">
        <Field label={tr("Printer name", "ຊື່ເຄື່ອງພິມ")}><input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("e.g. Pool Bar Printer", "ເຊັ່ນ ເຄື່ອງພິມບາສະລອຍນ້ຳ")} /></Field>
        <Field label={tr("IP address", "ທີ່ຢູ່ IP")}><input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="192.168.1.50" /></Field>
        <Field label={tr("Type", "ປະເພດ")}>
          <select value={type} onChange={(e) => setType(e.target.value)}>{["kitchen", "bar", "receipt"].map((t) => <option key={t} value={t}>{typeLabel(t)}</option>)}</select>
        </Field>
        <Field label={tr("Outlet", "ຈຸດຂາຍ")}>
          <select value={outlet} onChange={(e) => setOutlet(e.target.value)}>
            <option value="">—</option>
            {s.outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </Field>
        <button type="button" className="mini-btn primary" disabled={!name.trim() || add.isPending}
          onClick={async () => (await run(() => add.mutateAsync({ name, ip, type, outlet_id: outlet || null }), name)) && (setName(""), setIp(""))}>+ {tr("Add printer", "ເພີ່ມເຄື່ອງພິມ")}</button>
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
