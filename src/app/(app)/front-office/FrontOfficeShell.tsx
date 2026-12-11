"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { tr } from "@/lib/i18n";
import { DataState } from "@/components/ui";
import { WorkspaceShell, onPage, useWorkspaces } from "@/components/shell/WorkspaceShell";
import { FoPropContext, useFoProperties } from "@/features/frontoffice/api";

type Item = { href: string; label: string; group: string; hk?: boolean };
/** v249 Front Office menu (Housekeeping sees only rooms to clean and room status). */
const nav = (): Item[] => [
  { href: "/front-office/dashboard", label: tr("Dashboard", "ໜ້າຫຼັກ"), group: "home" },
  { href: "/front-office/calendar", label: tr("Reservation calendar", "ປະຕິທິນການຈອງ"), group: "res" },
  { href: "/front-office/new", label: tr("New reservation", "ຈອງໃໝ່"), group: "res" },
  { href: "/front-office/reservations", label: tr("Reservation list", "ລາຍການຈອງ"), group: "res" },
  { href: "/front-office/checkinout", label: tr("Check-in / check-out", "ເຊັກອິນ / ເຊັກເອົາ"), group: "res" },
  { href: "/front-office/trend", label: tr("Booking trend", "ແນວໂນ້ມການຈອງ"), group: "res" },
  { href: "/front-office/housekeeping", label: tr("Rooms to clean", "ຫ້ອງທີ່ຕ້ອງທຳຄວາມສະອາດ"), group: "rooms", hk: true },
  { href: "/front-office/status", label: tr("Room status", "ສະຖານະຫ້ອງ"), group: "rooms", hk: true },
  { href: "/front-office/inspect", label: tr("Room inspection", "ກວດຫ້ອງ"), group: "rooms" },
  { href: "/front-office/rates", label: tr("Room types & rates", "ປະເພດຫ້ອງ ແລະ ລາຄາ"), group: "rooms" },
  { href: "/front-office/setup", label: tr("Room setup", "ຕັ້ງຄ່າຫ້ອງ"), group: "rooms" },
  { href: "/front-office/customers", label: tr("Customer profile", "ໂປຣໄຟລ໌ແຂກ"), group: "guests" },
  { href: "/front-office/members", label: tr("Membership", "ສະມາຊິກ"), group: "guests" },
  { href: "/front-office/folio", label: tr("Guest folio", "ບັນຊີແຂກ"), group: "guests" },
  { href: "/front-office/companies", label: tr("Company profile", "ໂປຣໄຟລ໌ບໍລິສັດ"), group: "guests" },
  { href: "/front-office/revenue", label: tr("Revenue", "ລາຍຮັບ"), group: "money" },
  { href: "/front-office/cash", label: tr("Cash", "ເງິນສົດ"), group: "money" },
  { href: "/front-office/channels", label: tr("Channel manager", "ຈັດການຊ່ອງທາງ"), group: "money" },
  { href: "/front-office/sources", label: tr("Sources", "ແຫຼ່ງການຈອງ"), group: "money" },
  { href: "/front-office/docs", label: tr("Document setting", "ຕັ້ງຄ່າເອກະສານ"), group: "money" },
  { href: "/front-office/performance", label: tr("Occupancy, ADR & RevPAR", "ອັດຕາເຂົ້າພັກ, ADR ແລະ RevPAR"), group: "perf" },
];
const PROP_KEY = "yorsys.fo.property";

export function FrontOfficeShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const ws = useWorkspaces();
  const has = !!ws.data?.workspaces.some((w) => w.id === "frontoffice");
  const hk = ws.data?.role === "housekeeping";
  const items = nav().filter((n) => !hk || n.hk);
  const props = useFoProperties();
  const list = props.data?.properties ?? [];
  const [picked, setPicked] = useState(() => (typeof window === "undefined" ? "" : localStorage.getItem(PROP_KEY) ?? ""));
  const prop = list.some((p) => p.id === picked) ? picked : (list[0]?.id ?? "");
  const ctx = useMemo(() => ({ prop, setProp: (id: string) => { localStorage.setItem(PROP_KEY, id); setPicked(id); } }), [prop]);

  useEffect(() => {
    if (!ws.data) return;
    if (!has) return router.replace("/");
    if (!items.some((n) => onPage(pathname, n.href))) router.replace(items[0].href);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- items follow ws.data
  }, [ws.data, has, pathname, router]);

  const scope =
    list.length > 1 ? (
      <select className="pill-select" value={prop} onChange={(e) => ctx.setProp(e.target.value)} aria-label={tr("Resort", "ຣີສອດ")}>
        {list.map((p) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>
    ) : (
      (list[0]?.name ?? "—")
    );

  return (
    <FoPropContext.Provider value={ctx}>
      <WorkspaceShell
        workspace="frontoffice"
        subtitle={hk ? tr("Housekeeping", "ແມ່ບ້ານ") : tr("Front Office", "ພະແນກຕ້ອນຮັບ")}
        groups={[
          { id: "home", label: tr("Overview", "ພາບລວມ") },
          { id: "res", label: tr("Reservations", "ການຈອງ") },
          { id: "rooms", label: hk ? tr("Housekeeping", "ແມ່ບ້ານ") : tr("Rooms", "ຫ້ອງພັກ") },
          { id: "guests", label: tr("Guests", "ແຂກ") },
          { id: "money", label: tr("Money & setup", "ການເງິນ ແລະ ການຕັ້ງຄ່າ") },
          { id: "perf", label: tr("Performance", "ຜົນງານ") },
        ]}
        items={items.map((n) => ({ ...n, badge: 0 }))}
        scope={scope}
      >
        {ws.isLoading || ws.isError || !has || props.isLoading || !prop ? (
          <div className="subview">
            <DataState loading={ws.isLoading || props.isLoading || (!!ws.data && !has)} error={ws.error || props.error}>
              {!prop && <p className="empty">{tr("No resort has the hotel system (PMS) turned on for your account.", "ບໍ່ມີຣີສອດທີ່ເປີດລະບົບໂຮງແຮມ (PMS) ໃຫ້ບັນຊີຂອງເຈົ້າ.")}</p>}
            </DataState>
          </div>
        ) : (
          children
        )}
      </WorkspaceShell>
    </FoPropContext.Provider>
  );
}
