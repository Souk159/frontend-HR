"use client";

import { Lede } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { BillsView } from "@/features/inventory/purchasing";

/** v249 Payment status: every bill and whether it has been paid. */
export default function PaymentsPage() {
  return (
    <div className="subview">
      <Lede>{tr("Every bill and whether it has been paid. Credit bills stay “owed” until the CFO pays the supplier.", "ທຸກບິນ ແລະ ສະຖານະການຈ່າຍ. ບິນສິນເຊື່ອ ຈະເປັນ “ຕິດໜີ້” ຈົນກວ່າ CFO ຈ່າຍຜູ້ສະໜອງ.")}</Lede>
      <BillsView />
    </div>
  );
}
