"use client";

import { useState } from "react";
import { DataState, EmptyRow, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, fmtTime, lak } from "@/lib/format";
import { useBillRequests, type BillSnapshot } from "@/features/finance/api";
import { Tabs } from "@/features/finance/components";

type F = "" | "pending" | "approved" | "denied";

const lines = (s: BillSnapshot | null | undefined) =>
  (s?.lines ?? []).filter((l) => l.status !== "cancelled").map((l) => `${l.qty} × ${l.name}`).join(", ") || "—";

/** v249 Bill change requests: every correction or void asked for at the tills — before / after, who asked, who decided, when. */
export default function BillRequestsPage() {
  const [f, setF] = useState<F>("");
  const list = useBillRequests(f);
  return (
    <div className="subview">
      <Lede>
        {tr(
          "Kept for security — exactly when each correction or deletion of a paid bill was asked for, by whom, the exact before / after, and whether it was approved, denied or is still waiting. The F&B or Cashier Manager decides on the till.",
          "ເກັບໄວ້ເພື່ອຄວາມປອດໄພ — ເວລາທີ່ຂໍແກ້ ຫຼື ລຶບບິນທີ່ຈ່າຍແລ້ວ, ໃຜຂໍ, ກ່ອນ / ຫຼັງ ແນວໃດ, ແລະ ອະນຸມັດ, ປະຕິເສດ ຫຼື ຍັງລໍຖ້າ. ຜູ້ຈັດການ F&B ຫຼື ຫົວໜ້າແຄັດເຊຍ ເປັນຜູ້ຕັດສິນຢູ່ເຄື່ອງຂາຍ.",
        )}
      </Lede>
      <Tabs<F> value={f} onChange={setF} items={[["", tr("All", "ທັງໝົດ")], ["pending", tr("Pending", "ລໍຖ້າ")], ["approved", tr("Approved", "ອະນຸມັດ")], ["denied", tr("Denied", "ປະຕິເສດ")]]} />
      <DataState loading={list.isLoading} error={list.error}>
        <Table head={[tr("Asked", "ເວລາຂໍ"), tr("Receipt", "ເລກບິນ"), tr("What", "ຂໍຫຍັງ"), tr("Before", "ກ່ອນ"), tr("After", "ຫຼັງ"), tr("Asked by", "ຂໍໂດຍ"), tr("Decision", "ການຕັດສິນ")]}>
          {(list.data ?? []).length === 0 && <EmptyRow cols={7}>{tr("No bill change requests.", "ບໍ່ມີຄຳຂໍແກ້ໄຂບິນ.")}</EmptyRow>}
          {(list.data ?? []).map((r) => (
            <tr key={r.id}>
              <td style={{ whiteSpace: "nowrap" }}>{fmtDate(r.created_at.slice(0, 10))} <span className="c-soft">{fmtTime(r.created_at)}</span></td>
              <td>
                <span className="mono">{r.bill_no}</span>
                <div className="hint">{[r.table, r.outlet].filter(Boolean).join(" · ")}</div>
              </td>
              <td>
                {r.kind === "void" ? tr("Delete whole bill", "ລຶບທັງບິນ") : tr("Edit bill", "ແກ້ບິນ")}
                {r.reason && <div className="hint">{r.reason}</div>}
              </td>
              <td className="hint">{lines(r.before)}<br /><b className="mono">{lak(r.before?.total ?? 0)}</b></td>
              <td className="hint">
                {r.status !== "approved" ? "—" : r.kind === "void" ? tr("Deleted", "ລຶບແລ້ວ") : (<>{lines(r.after)}<br /><b className="mono">{lak(r.after?.total ?? 0)}</b></>)}
              </td>
              <td>{r.requested_by}</td>
              <td>
                {r.status === "pending" ? <span className="tag-pending">{tr("Pending", "ລໍຖ້າ")}</span> : r.status === "approved" ? <span className="tag-ok">{tr("Approved", "ອະນຸມັດ")}</span> : <span className="tag-low">{tr("Denied", "ປະຕິເສດ")}</span>}
                {r.decided_by && <div className="hint">{r.decided_by}{r.decided_at && ` · ${fmtDate(r.decided_at.slice(0, 10))} ${fmtTime(r.decided_at)}`}</div>}
              </td>
            </tr>
          ))}
        </Table>
      </DataState>
    </div>
  );
}
