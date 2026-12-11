"use client";

import { DataState, Lede, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, fmtMonth } from "@/lib/format";
import { usePeriods, useRequestClose, useSignClose, type Period } from "@/features/finance/api";

const STATUS: Record<Period["status"], [string, string, string]> = {
  closed: ["🔒 Closed permanently", "🔒 ປິດຖາວອນແລ້ວ", "tag-ok"],
  ready: ["Ready to close", "ພ້ອມປິດ", "tag-pending"],
  waiting: ["Waiting for COO / CEO", "ລໍຖ້າ COO / CEO", "tag-pending"],
  open: ["Open — current month", "ເປີດ — ເດືອນປັດຈຸບັນ", "tag-muted"],
};

/** v249 Month-end close: the Accountant asks, the COO or CEO signs it off — locked for good. */
export default function ClosePage() {
  const p = usePeriods();
  const request = useRequestClose();
  const sign = useSignClose();
  const dlg = useDialogs();
  const pending = (p.data?.pending_cost_messages ?? 0) + (p.data?.pending_revenue_messages ?? 0);

  async function ask(month: string) {
    if (pending > 0 && !window.confirm(tr(`${pending} cost / revenue message(s) are still waiting to be added. Close ${fmtMonth(month)} anyway?`, `ຍັງມີ ${pending} ຂໍ້ຄວາມ ລໍຖ້າບັນທຶກ. ຈະສົ່ງປິດ ${fmtMonth(month)} ເລີຍບໍ?`))) return;
    try {
      await request.mutateAsync(month);
      dlg.success(tr("Sent for sign-off", "ສົ່ງຂໍເຊັນແລ້ວ"), tr(`The COO or CEO can now close ${fmtMonth(month)}.`, `COO ຫຼື CEO ສາມາດປິດ ${fmtMonth(month)} ໄດ້ແລ້ວ.`));
    } catch (e) {
      dlg.error(tr("Could not send", "ສົ່ງບໍ່ໄດ້"), e);
    }
  }
  async function close(month: string) {
    if (!window.confirm(tr(`Close ${fmtMonth(month)} for good? Nothing dated in it can be added or changed afterwards, in any role.`, `ປິດ ${fmtMonth(month)} ຖາວອນ? ຫຼັງຈາກນີ້ ບໍ່ມີໃຜເພີ່ມ ຫຼື ແກ້ຫຍັງໃນເດືອນນີ້ໄດ້ອີກ.`))) return;
    try {
      await sign.mutateAsync(month);
      dlg.success(tr("Month closed", "ປິດເດືອນແລ້ວ"), tr(`${fmtMonth(month)} is locked.`, `${fmtMonth(month)} ລັອກແລ້ວ.`));
    } catch (e) {
      dlg.error(tr("Could not close", "ປິດບໍ່ໄດ້"), e);
    }
  }

  return (
    <div className="subview">
      <Lede>
        {tr(
          "A closed month is locked permanently: no cost, revenue or Income Statement entry dated in it can be added or changed again, in any role. The Accountant sends a month for closing; the COO or CEO signs it off.",
          "ເດືອນທີ່ປິດແລ້ວ ຖືກລັອກຖາວອນ: ບໍ່ມີໃຜເພີ່ມ ຫຼື ແກ້ຕົ້ນທຶນ, ລາຍຮັບ ທີ່ລົງວັນທີໃນເດືອນນັ້ນໄດ້ອີກ. ບັນຊີສົ່ງຂໍປິດ; COO ຫຼື CEO ເປັນຜູ້ເຊັນປິດ.",
        )}
      </Lede>
      {pending > 0 && (
        <p className="pay-period">
          {tr(`${pending} cost / revenue message(s) still waiting to be added — add them before closing.`, `ຍັງມີ ${pending} ຂໍ້ຄວາມ ລໍຖ້າບັນທຶກ — ບັນທຶກກ່ອນປິດເດືອນ.`)}
        </p>
      )}
      <DataState loading={p.isLoading} error={p.error}>
        <div className="fin-periods">
          {(p.data?.periods ?? []).map((m) => (
            <div className={`card fin-period ${m.status}`} key={m.month}>
              <h3>{fmtMonth(m.month)}</h3>
              <span className={STATUS[m.status][2]}>{tr(STATUS[m.status][0], STATUS[m.status][1])}</span>
              <p className="hint">
                {m.status === "closed"
                  ? tr(`Signed off by ${m.closed_by} · ${fmtDate(m.closed_at?.slice(0, 10))}`, `ເຊັນປິດໂດຍ ${m.closed_by} · ${fmtDate(m.closed_at?.slice(0, 10))}`)
                  : m.status === "waiting"
                    ? tr(`Sent by ${m.requested_by} · ${fmtDate(m.requested_at?.slice(0, 10))}`, `ສົ່ງໂດຍ ${m.requested_by} · ${fmtDate(m.requested_at?.slice(0, 10))}`)
                    : m.status === "ready"
                      ? tr("The month has ended.", "ເດືອນນີ້ສິ້ນສຸດແລ້ວ.")
                      : tr("Still taking entries.", "ຍັງບັນທຶກໄດ້.")}
              </p>
              {m.status === "ready" && (
                <button type="button" className="submit-btn" disabled={request.isPending} onClick={() => ask(m.month)}>
                  {tr("Send for COO / CEO sign-off", "ສົ່ງຂໍ COO / CEO ເຊັນ")}
                </button>
              )}
              {m.status === "waiting" && p.data?.can_sign && (
                <button type="button" className="submit-btn" disabled={sign.isPending} onClick={() => close(m.month)}>
                  {tr("Sign off and close", "ເຊັນ ແລະ ປິດເດືອນ")}
                </button>
              )}
            </div>
          ))}
        </div>
      </DataState>
    </div>
  );
}
