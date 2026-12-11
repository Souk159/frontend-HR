"use client";

import { DataState, EmptyRow, Lede, Table, Tag } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak } from "@/lib/format";
import { useFoCash } from "@/features/frontoffice/api";

/** v249 fo-cash: cash the desk took each day, and whether it reached the cashier manager. */
export default function FoCash() {
  const c = useFoCash();
  const rows = c.data ?? [];
  const stage = (s: string) =>
    s === "with_cashier_manager" ? <Tag kind="ok">{tr("With cashier manager", "ຢູ່ກັບຜູ້ຈັດການແຄຊເຊຍ")}</Tag>
    : s === "to_cashier_manager" ? <Tag kind="low">{tr("Hand to cashier manager", "ຕ້ອງສົ່ງໃຫ້ຜູ້ຈັດການແຄຊເຊຍ")}</Tag>
    : <Tag kind="pending">{tr("At the desk (today)", "ຢູ່ເຄົາເຕີ (ມື້ນີ້)")}</Tag>;
  return (
    <div className="subview">
      <Lede>{tr("Cash taken at the desk each day. Yesterday's cash should be handed to the cashier manager.", "ເງິນສົດທີ່ຮັບຢູ່ເຄົາເຕີແຕ່ລະມື້. ເງິນມື້ວານ ຕ້ອງສົ່ງໃຫ້ຜູ້ຈັດການແຄຊເຊຍ.")}</Lede>
      <DataState loading={c.isLoading} error={c.error}>
        <Table head={[tr("Date", "ວັນທີ"), tr("Payments", "ລາຍການ"), tr("Cash", "ເງິນສົດ"), tr("Where it is", "ຢູ່ໃສ")]}>
          {rows.length === 0 && <EmptyRow cols={4}>{tr("No cash taken yet.", "ຍັງບໍ່ມີເງິນສົດ.")}</EmptyRow>}
          {rows.map((x) => (
            <tr key={x.date}>
              <td>{fmtDate(x.date)}</td>
              <td className="mono">{x.payments}</td>
              <td className="mono">{lak(x.amount)}</td>
              <td>{stage(x.stage)}</td>
            </tr>
          ))}
        </Table>
      </DataState>
    </div>
  );
}
