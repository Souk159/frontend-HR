"use client";

import { DataState, Lede } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useFinAudit } from "@/features/finance/api";
import { AuditTable } from "@/features/finance/components";

/** Every edit and deletion of a saved Finance record, and every close — who did it and exactly when. */
export default function AuditPage() {
  const a = useFinAudit();
  return (
    <div className="subview">
      <Lede>
        {tr(
          "Every change to a saved record — edits, deletions, Income Statement fixes, rejected messages and month closes — with who did it and exactly when. The GM, COO and CEO see the same log.",
          "ທຸກການປ່ຽນແປງຂອງຂໍ້ມູນທີ່ບັນທຶກແລ້ວ — ແກ້ໄຂ, ລຶບ, ແກ້ງົບກຳໄລຂາດທຶນ, ປະຕິເສດຂໍ້ຄວາມ ແລະ ປິດເດືອນ — ໃຜເຮັດ ແລະ ເວລາໃດ. GM, COO ແລະ CEO ເຫັນຄືກັນ.",
        )}
      </Lede>
      <DataState loading={a.isLoading} error={a.error}>
        <div className="card">
          <AuditTable rows={a.data ?? []} />
        </div>
      </DataState>
    </div>
  );
}
