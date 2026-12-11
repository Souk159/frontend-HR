"use client";

import { Lede } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { TeamNotesView } from "@/features/inventory/purchasing";

export default function NotificationsPage() {
  return (
    <div className="subview">
      <Lede>{tr("Updates sent to your team by other departments — approvals, purchases, payment status and bill settlements.", "ຂໍ້ຄວາມທີ່ພະແນກອື່ນສົ່ງຫາທີມ — ການອະນຸມັດ, ການຊື້, ສະຖານະການຈ່າຍ ແລະ ການຊຳລະບິນ.")}</Lede>
      <TeamNotesView />
    </div>
  );
}
