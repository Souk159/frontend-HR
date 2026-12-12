"use client";

import { DataState, EmptyRow, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { roleLabel } from "@/features/hr/utils";
import { useMgrOutlets, useMgrStaff, useSaveStaff, type StaffMember } from "@/features/outlets/api";

const tabLabel = (t: string) => ({ table: tr("Table", "ໂຕະ"), sell: tr("Sell", "ຂາຍ"), history: tr("Sell history", "ປະຫວັດການຂາຍ"), shift: tr("Close shift", "ປິດກະ"), todo: tr("To-do list", "ລາຍການວຽກ") })[t] ?? t;

/** v249 Staff & access: switch cashier staff on or off, and choose which POS tabs each one can open. */
export default function StaffPage() {
  const s = useMgrStaff();
  const outlets = (useMgrOutlets().data ?? []).filter((o) => !o.is_store);
  const save = useSaveStaff();
  const dlg = useDialogs();
  async function run(fn: () => Promise<unknown>) {
    try {
      await fn();
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  const tabs = s.data?.tabs ?? [];
  // the selling points of the person's resort (all resorts when they have none)
  const placesOf = (m: StaffMember) => outlets.filter((o) => !m.property_id || o.property_id === m.property_id);
  const toggleOutlet = (m: StaffMember, id: string) =>
    run(() => save.mutateAsync({ id: m.id, outlets: m.outlets.includes(id) ? m.outlets.filter((x) => x !== id) : [...m.outlets, id] }));
  const toggleTab = (m: StaffMember, t: string, on: boolean) => run(() => save.mutateAsync({ id: m.id, tabs: on ? [...m.tabs, t] : m.tabs.filter((x) => x !== t) }));
  return (
    <div className="subview">
      <Lede>{tr("The Admin gives someone the Server / Cashier role — here you switch them on or off at the tills and decide exactly which POS tabs each person can open and at which outlets (none ticked = every outlet of their resort). Their PIN is set on the till.", "Admin ໃຫ້ບົດບາດ ພະນັກງານບໍລິການ / ແຄັດເຊຍ — ຢູ່ນີ້ເປີດ ຫຼື ປິດການໃຊ້ເຄື່ອງຂາຍ ແລະ ເລືອກວ່າແຕ່ລະຄົນເປີດແຖບໃດໄດ້ ແລະ ໃຊ້ໄດ້ຢູ່ຈຸດຂາຍໃດ (ບໍ່ໝາຍ = ທຸກຈຸດຂາຍໃນຣີສອດ). PIN ຕັ້ງຢູ່ເຄື່ອງຂາຍ.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        <Table head={[tr("Name", "ຊື່"), tr("Role", "ບົດບາດ"), ...tabs.map(tabLabel), tr("PIN", "PIN"), tr("Works at", "ໃຊ້ໄດ້ຢູ່ຈຸດຂາຍ"), tr("At the tills", "ໃຊ້ເຄື່ອງຂາຍ")]}>
          {(s.data?.staff ?? []).length === 0 && <EmptyRow cols={tabs.length + 5}>{tr("No cashier or kitchen staff yet.", "ຍັງບໍ່ມີພະນັກງານແຄັດເຊຍ ຫຼື ຄົວ.")}</EmptyRow>}
          {(s.data?.staff ?? []).map((m) => (
            <tr key={m.id} style={!m.active ? { opacity: 0.55 } : undefined}>
              <td><b>{m.name}</b><div className="hint">{[m.department, m.property].filter(Boolean).join(" · ") || m.username}</div></td>
              <td>{roleLabel(m.role)}</td>
              {tabs.map((t) => (
                <td key={t}><input type="checkbox" className="fin-switch" disabled={save.isPending || m.role === "kitchen"} checked={m.tabs.includes(t)} onChange={(e) => toggleTab(m, t, e.target.checked)} /></td>
              ))}
              <td>{m.has_pin ? <span className="tag-ok">✓</span> : <span className="tag-muted">{tr("not set", "ຍັງບໍ່ຕັ້ງ")}</span>}</td>
              <td>
                <div className="chip-row">
                  {m.outlets.length === 0 && <span className="tag-ok">{tr("Every outlet", "ທຸກຈຸດ")}</span>}
                  {placesOf(m).length > 1 &&
                    placesOf(m).map((o) => (
                      <button key={o.id} type="button" className="mini-btn" disabled={save.isPending} onClick={() => toggleOutlet(m, o.id)}
                        style={m.outlets.includes(o.id) ? { background: "var(--jade)", color: "#fff", borderColor: "var(--jade)" } : undefined}
                        title={tr("Tick to allow only the ticked outlets; none ticked = every outlet", "ໝາຍເພື່ອໃຫ້ໃຊ້ໄດ້ສະເພາະຈຸດທີ່ໝາຍ; ບໍ່ໝາຍ = ທຸກຈຸດ")}>
                        {m.outlets.includes(o.id) ? "✓ " : ""}{o.name}
                      </button>
                    ))}
                </div>
              </td>
              <td>
                <button type="button" className={m.active ? "mini-btn flag" : "mini-btn"} disabled={save.isPending} onClick={() => run(() => save.mutateAsync({ id: m.id, active: !m.active }))}>
                  {m.active ? tr("Deactivate", "ປິດ") : tr("Activate", "ເປີດ")}
                </button>
              </td>
            </tr>
          ))}
        </Table>
      </DataState>
    </div>
  );
}
