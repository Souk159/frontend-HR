"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DataState, Lede } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useFoState } from "@/features/frontoffice/api";
import { BookingForm } from "@/features/frontoffice/ui";

/** v249 fo-new: book a room — only rooms free for every night of the stay are offered. */
function FoNewInner() {
  const s = useFoState();
  const sp = useSearchParams();
  const router = useRouter();
  return (
    <div className="subview">
      <Lede>{tr("Book a room — guest details, dates and rate. Only rooms that are free for every night of the stay are offered.", "ຈອງຫ້ອງ — ຂໍ້ມູນແຂກ, ວັນທີ ແລະ ລາຄາ. ສະແດງສະເພາະຫ້ອງທີ່ວ່າງທຸກຄືນ.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        {s.data && (
          <div className="card">
            <BookingForm st={s.data} initial={{ room_id: sp.get("room") ?? undefined, check_in: sp.get("date") ?? undefined }} onDone={() => router.push("/front-office/reservations")} />
          </div>
        )}
      </DataState>
    </div>
  );
}

export default function FoNew() {
  return (
    <Suspense>
      <FoNewInner />
    </Suspense>
  );
}
