"use client";

import { useState } from "react";
import { DataState, EmptyRow, Field, Lede, Modal, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, fmtTime, lak } from "@/lib/format";
import { useInvItems, useMoves, useReceipts, useSends, type DocLine } from "@/features/inventory/api";
import { OutletSelect, kindLabel, qty } from "@/features/inventory/components";
import { Tabs } from "@/features/finance/components";

type Tab = "rec" | "send" | "moves";
const sendType = (t: string) => ({ transfer: tr("Transfer", "ໂອນ"), direct: tr("Direct use", "ໃຊ້ໂດຍກົງ"), project: tr("Project", "ໂຄງການ"), asset: tr("Asset", "ຊັບສິນ") })[t] ?? t;

/** v249 Receive & send history, plus every stock move of an item (sales, counts, corrections…). */
export default function HistoryPage() {
  const [tab, setTab] = useState<Tab>("rec");
  const rec = useReceipts();
  const sends = useSends();
  const [open, setOpen] = useState<{ title: string; lines: DocLine[] } | null>(null);
  return (
    <div className="subview">
      <Lede>{tr("Every delivery and every send, newest first. Click one to see what was on it. “Stock moves” shows every change of an item's stock — sales at the tills, counts, corrections and write-offs too.", "ທຸກການຮັບ ແລະ ການສົ່ງ ລຽງໃໝ່ສຸດກ່ອນ. ກົດເພື່ອເບິ່ງລາຍການ. “ການເຄື່ອນໄຫວສະຕັອກ” ສະແດງທຸກການປ່ຽນແປງ — ການຂາຍ, ການນັບ, ການແກ້ໄຂ ແລະ ການຕັດອອກ.")}</Lede>
      <Tabs<Tab> value={tab} onChange={setTab} items={[["rec", tr("Received", "ຮັບເຂົ້າ")], ["send", tr("Sent", "ສົ່ງອອກ")], ["moves", tr("Stock moves", "ການເຄື່ອນໄຫວສະຕັອກ")]]} />
      {tab === "rec" && (
        <DataState loading={rec.isLoading} error={rec.error}>
          <Table head={[tr("Date", "ວັນທີ"), tr("No.", "ເລກທີ"), tr("Supplier", "ຜູ້ສະໜອງ"), tr("Into", "ເຂົ້າ"), tr("Items", "ລາຍການ"), tr("Value", "ມູນຄ່າ"), tr("By", "ໂດຍ")]}>
            {(rec.data ?? []).length === 0 && <EmptyRow cols={7}>{tr("Nothing received yet.", "ຍັງບໍ່ມີການຮັບ.")}</EmptyRow>}
            {(rec.data ?? []).map((r) => (
              <tr key={r.id} style={{ cursor: "pointer" }} onClick={() => setOpen({ title: `${r.no} · ${r.supplier}`, lines: r.lines })}>
                <td>{fmtDate(r.date)} <span className="c-soft">{fmtTime(r.at)}</span></td><td className="mono">{r.no}</td><td>{r.supplier || "—"}</td><td>{r.outlet}</td>
                <td className="mono">{r.lines.length}</td><td className="mono">{lak(r.total)}</td><td>{r.by}</td>
              </tr>
            ))}
          </Table>
        </DataState>
      )}
      {tab === "send" && (
        <DataState loading={sends.isLoading} error={sends.error}>
          <Table head={[tr("Date", "ວັນທີ"), tr("No.", "ເລກທີ"), tr("Type", "ປະເພດ"), tr("From → to", "ຈາກ → ໄປ"), tr("Items", "ລາຍການ"), tr("Value", "ມູນຄ່າ"), tr("By", "ໂດຍ")]}>
            {(sends.data ?? []).length === 0 && <EmptyRow cols={7}>{tr("Nothing sent yet.", "ຍັງບໍ່ມີການສົ່ງ.")}</EmptyRow>}
            {(sends.data ?? []).map((s) => (
              <tr key={s.id} style={{ cursor: "pointer" }} onClick={() => setOpen({ title: `${s.no} · ${s.from} → ${s.to || sendType(s.type)}`, lines: s.lines })}>
                <td>{fmtDate(s.at.slice(0, 10))} <span className="c-soft">{fmtTime(s.at)}</span></td><td className="mono">{s.no}</td><td>{sendType(s.type)}</td>
                <td>{s.from} → {s.to || (s.type === "direct" ? tr("Income Statement (cost)", "ງົບກຳໄລຂາດທຶນ (ຕົ້ນທຶນ)") : tr("Asset register", "ທະບຽນຊັບສິນ"))}</td>
                <td className="mono">{s.lines.length}</td><td className="mono">{lak(s.total)}</td><td>{s.by}</td>
              </tr>
            ))}
          </Table>
        </DataState>
      )}
      {tab === "moves" && <Moves />}
      <Modal wide open={!!open} onClose={() => setOpen(null)} title={open?.title ?? ""}>
        {open && (
          <Table head={[tr("Item", "ສິນຄ້າ"), tr("Qty", "ຈຳນວນ"), tr("Cost / unit", "ຕົ້ນທຶນ/ໜ່ວຍ"), tr("Value", "ມູນຄ່າ"), tr("Expiry", "ໝົດອາຍຸ")]}>
            {open.lines.map((l, i) => (
              <tr key={i}><td>{l.name}</td><td className="mono">{qty(l.qty)} {l.unit}</td><td className="mono">{lak(l.unit_cost)}</td><td className="mono">{lak(l.qty * l.unit_cost)}</td><td>{l.expiry_date ? fmtDate(l.expiry_date) : "—"}</td></tr>
            ))}
          </Table>
        )}
      </Modal>
    </div>
  );
}

function Moves() {
  const items = useInvItems();
  const [item, setItem] = useState("");
  const [outlet, setOutlet] = useState("");
  const m = useMoves({ item_id: item || undefined, outlet_id: outlet || undefined });
  return (
    <>
      <div className="land-row">
        <Field label={tr("Item", "ສິນຄ້າ")} grow={2}>
          <select value={item} onChange={(e) => setItem(e.target.value)}>
            <option value="">{tr("All items", "ທຸກສິນຄ້າ")}</option>
            {(items.data ?? []).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </Field>
        <Field label={tr("Outlet", "ຈຸດ")} grow={2}><OutletSelect value={outlet} onChange={setOutlet} all={tr("All outlets", "ທຸກຈຸດ")} /></Field>
      </div>
      <DataState loading={m.isLoading} error={m.error}>
        <Table head={[tr("When", "ເວລາ"), tr("Item", "ສິນຄ້າ"), tr("Outlet", "ຈຸດ"), tr("What", "ປະເພດ"), tr("Change", "ປ່ຽນແປງ"), tr("After", "ຄົງເຫຼືອ"), tr("Ref / note", "ອ້າງອີງ"), tr("By", "ໂດຍ")]}>
          {(m.data ?? []).length === 0 && <EmptyRow cols={8}>{tr("No stock moves.", "ບໍ່ມີການເຄື່ອນໄຫວ.")}</EmptyRow>}
          {(m.data ?? []).map((x) => (
            <tr key={x.id}>
              <td style={{ whiteSpace: "nowrap" }}>{fmtDate(x.at.slice(0, 10))} <span className="c-soft">{fmtTime(x.at)}</span></td>
              <td>{x.name}</td><td>{x.outlet}</td><td>{kindLabel(x.kind)}</td>
              <td className={`mono ${x.qty < 0 ? "c-clay" : "c-moss"}`}>{x.qty > 0 ? "+" : ""}{qty(x.qty)} {x.unit}</td>
              <td className="mono">{qty(x.qty_after)}</td>
              <td className="hint">{[x.ref, x.note].filter(Boolean).join(" · ") || "—"}</td><td>{x.by}</td>
            </tr>
          ))}
        </Table>
      </DataState>
    </>
  );
}
