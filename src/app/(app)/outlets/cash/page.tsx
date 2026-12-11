"use client";

import { DataState, EmptyRow, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, fmtTime, lak } from "@/lib/format";
import { useCashChain, useCashHandoff, useCashMove, type CashItem } from "@/features/outlets/api";

type Action = "fnb_accept" | "fnb_send" | "cm_accept";

/** v249 Cash handover: staff shift close → F&B Manager → Cashier Manager → CFO. */
export default function CashPage() {
  const chain = useCashChain();
  const move = useCashMove();
  const handoff = useCashHandoff();
  const dlg = useDialogs();
  const role = chain.data?.role ?? "";
  const items = chain.data?.items ?? [];
  const at = (s: CashItem["stage"]) => items.filter((i) => i.stage === s);
  const sum = (l: CashItem[]) => l.reduce((a, i) => a + i.amount, 0);
  const isFnb = role !== "cashier_manager";
  const isCm = role !== "fnb_manager";

  async function run(action: Action, ids: string[]) {
    try {
      const res = await move.mutateAsync({ ids, action });
      dlg.success(tr("Done", "ສຳເລັດ"), lak(res.total));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  async function handOver() {
    const amt = sum(at("cm"));
    if (!window.confirm(tr(`Hand ${lak(amt)} to the CFO now?`, `ສົ່ງ ${lak(amt)} ໃຫ້ CFO ດຽວນີ້?`))) return;
    try {
      await handoff.mutateAsync();
      dlg.success(tr("Handed to the CFO", "ສົ່ງໃຫ້ CFO ແລ້ວ"), tr(`${lak(amt)} — the CFO has been told to count it.`, `${lak(amt)} — ແຈ້ງ CFO ໃຫ້ນັບແລ້ວ.`));
    } catch (e) {
      dlg.error(tr("Could not hand over", "ສົ່ງບໍ່ໄດ້"), e);
    }
  }
  const stageTable = (list: CashItem[], action: Action | null, label: string) => (
    <Table head={[tr("From", "ຈາກ"), tr("Outlet", "ຈຸດ"), tr("Date", "ວັນທີ"), tr("Cash", "ເງິນສົດ"), ""]}>
      {list.length === 0 && <EmptyRow cols={5}>{tr("Nothing here.", "ບໍ່ມີ.")}</EmptyRow>}
      {list.map((i) => (
        <tr key={i.id}>
          <td>{i.source === "frontdesk" ? tr("Front desk", "ພະແນກຕ້ອນຮັບ") : i.staff}{i.fnb_by && <div className="hint">{tr(`via ${i.fnb_by}`, `ຜ່ານ ${i.fnb_by}`)}</div>}</td>
          <td>{i.outlet}<div className="hint">{i.property}</div></td>
          <td>{fmtDate(i.date)}</td>
          <td className="mono">{lak(i.amount)}</td>
          <td style={{ textAlign: "right" }}>{action && <button type="button" className="mini-btn" disabled={move.isPending} onClick={() => run(action, [i.id])}>{label}</button>}</td>
        </tr>
      ))}
    </Table>
  );

  return (
    <div className="subview">
      <Lede>{tr("Cash moves along a chain so nothing gets lost: a closed till shift goes to the F&B Manager (F&B outlets), who sends it on to the Cashier Manager; other outlets and the front desk come straight to the Cashier Manager, who hands the total to the CFO to count.", "ເງິນສົດເດີນຕາມຂັ້ນຕອນ ເພື່ອບໍ່ໃຫ້ຫາຍ: ການປິດກະ ໄປຫາຜູ້ຈັດການ F&B (ຈຸດ F&B) ແລ້ວສົ່ງຕໍ່ຫົວໜ້າແຄັດເຊຍ; ຈຸດອື່ນ ແລະ ພະແນກຕ້ອນຮັບ ມາຫາຫົວໜ້າແຄັດເຊຍໂດຍກົງ, ແລ້ວສົ່ງໃຫ້ CFO ນັບ.")}</Lede>
      <DataState loading={chain.isLoading} error={chain.error}>
        <div className="kpi-row">
          {[["staff", tr("Waiting for F&B", "ລໍຖ້າ F&B")], ["fnb", tr("With F&B", "ຢູ່ກັບ F&B")], ["to_cm", tr("Waiting for Cashier Mgr.", "ລໍຖ້າຫົວໜ້າແຄັດເຊຍ")], ["cm", tr("On hand — for the CFO", "ຢູ່ໃນມື — ໃຫ້ CFO")]].map(([s, l], k) => (
            <div key={s} className={`kpi-card${k === 3 ? " dark" : ""}`}><div className="kpi-label">{l}</div><div className="kpi-val">{lak(sum(at(s as CashItem["stage"])))}</div><div className="kpi-sub">{at(s as CashItem["stage"]).length}</div></div>
          ))}
        </div>
        {isFnb && (
          <div className="dash-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <div className="card"><h3 className="dash-h">{tr("F&B — shift closes to accept", "F&B — ການປິດກະ ທີ່ຕ້ອງຮັບ")}</h3>{stageTable(at("staff"), "fnb_accept", tr("Accept", "ຮັບ"))}</div>
            <div className="card"><h3 className="dash-h">{tr("F&B — with you", "F&B — ຢູ່ກັບເຈົ້າ")}</h3>{stageTable(at("fnb"), "fnb_send", tr("Send to Cashier Mgr.", "ສົ່ງໃຫ້ຫົວໜ້າແຄັດເຊຍ"))}
              {at("fnb").length > 1 && <div className="modal-actions"><button type="button" className="submit-btn" onClick={() => run("fnb_send", at("fnb").map((i) => i.id))}>{tr(`Send all — ${lak(sum(at("fnb")))}`, `ສົ່ງທັງໝົດ — ${lak(sum(at("fnb")))}`)}</button></div>}
            </div>
          </div>
        )}
        {isCm && (
          <div className="dash-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <div className="card"><h3 className="dash-h">{tr("Cashier Mgr. — pending", "ຫົວໜ້າແຄັດເຊຍ — ລໍຖ້າຮັບ")}</h3>{stageTable(at("to_cm"), "cm_accept", tr("Accept", "ຮັບ"))}</div>
            <div className="card">
              <h3 className="dash-h">{tr("Cash on hand", "ເງິນສົດຢູ່ໃນມື")}</h3>
              <div className="pay-total" style={{ margin: "6px 0 12px" }}>{lak(sum(at("cm")))}</div>
              {stageTable(at("cm"), null, "")}
              <div className="modal-actions"><button type="button" className="submit-btn" disabled={!at("cm").length || handoff.isPending} onClick={handOver}>💰 {tr("Mark handed to the CFO", "ໝາຍວ່າສົ່ງໃຫ້ CFO ແລ້ວ")}</button></div>
            </div>
          </div>
        )}
        <div className="card">
          <h3 className="dash-h">{tr("Handed to the CFO", "ສົ່ງໃຫ້ CFO ແລ້ວ")}</h3>
          <Table head={[tr("Handed over", "ສົ່ງເມື່ອ"), tr("By", "ໂດຍ"), tr("Handovers", "ລາຍການ"), tr("Cash", "ເງິນສົດ"), tr("CFO counted", "CFO ນັບໄດ້")]}>
            {(chain.data?.handoffs ?? []).length === 0 && <EmptyRow cols={5}>{tr("Nothing handed over yet.", "ຍັງບໍ່ໄດ້ສົ່ງ.")}</EmptyRow>}
            {(chain.data?.handoffs ?? []).map((h) => (
              <tr key={h.id}>
                <td>{fmtDate(h.handed_at.slice(0, 10))} <span className="c-soft">{fmtTime(h.handed_at)}</span></td><td>{h.handed_by}</td><td className="mono">{h.items}</td><td className="mono">{lak(h.amount)}</td>
                <td>{h.counted == null ? <span className="tag-pending">{tr("Waiting for the CFO to count", "ລໍຖ້າ CFO ນັບ")}</span> : h.counted === h.amount ? <span className="tag-ok">{tr("Counted — matches", "ນັບແລ້ວ — ກົງ")}</span> : <span className="tag-low">{tr(`Counted ${lak(h.counted)} — difference ${lak(h.counted - h.amount)}`, `ນັບໄດ້ ${lak(h.counted)} — ຕ່າງ ${lak(h.counted - h.amount)}`)}</span>}</td>
              </tr>
            ))}
          </Table>
        </div>
      </DataState>
    </div>
  );
}
