"use client";

import { useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useRemindApproval } from "@/features/hr/api";

/** v249 "Remind": nudge whoever still has to sign a waiting request (shows on their dashboard). */
export function RemindBtn({ approvalId }: { approvalId: string }) {
  const dialogs = useDialogs();
  const remind = useRemindApproval();
  async function run() {
    try {
      const res = await remind.mutateAsync(approvalId);
      const who = res.reminded.map((r) => r.toUpperCase()).join(" & ");
      dialogs.success(tr("Reminder sent", "ສົ່ງການເຕືອນແລ້ວ"), tr(`Reminder sent to ${who}.`, `ສົ່ງການເຕືອນໃຫ້ ${who} ແລ້ວ.`));
    } catch (err) {
      dialogs.error(tr("Could not remind", "ເຕືອນບໍ່ສຳເລັດ"), err);
    }
  }
  return (
    <button type="button" className="mini-btn" onClick={run} disabled={remind.isPending}>
      {tr("🔔 Remind", "🔔 ເຕືອນ")}
    </button>
  );
}
