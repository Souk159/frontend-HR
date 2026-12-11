"use client";

import Link from "next/link";
import { DataState, Lede, Table } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { lak } from "@/lib/format";
import { useFoState } from "@/features/frontoffice/api";

/** v249 fo-channel: the channel manager. No OTA is connected yet — this shows the prices each channel would get (price headers per source) so they can be keyed into the extranets by hand. */
export default function FoChannels() {
  const s = useFoState();
  const st = s.data;
  const otas = (st?.sources ?? []).filter((x) => !x.builtin || /booking|agoda|expedia|trip|airbnb/i.test(x.name));
  return (
    <div className="subview">
      <Lede>{tr("No online travel agency is connected to the system yet, so availability and prices are not pushed automatically. Below are the prices set for each channel — update the OTA extranets by hand to match.", "ຍັງບໍ່ໄດ້ເຊື່ອມຕໍ່ OTA ໃດກັບລະບົບ, ຫ້ອງວ່າງ ແລະ ລາຄາ ຈຶ່ງຍັງບໍ່ສົ່ງອອກອັດຕະໂນມັດ. ລຸ່ມນີ້ແມ່ນລາຄາທີ່ຕັ້ງໄວ້ສຳລັບແຕ່ລະຊ່ອງທາງ — ໃຫ້ອັບເດດໃນ extranet ຂອງ OTA ໃຫ້ກົງກັນ.")}</Lede>
      <DataState loading={s.isLoading} error={s.error}>
        <div className="card">
          <h3 className="dash-h">{tr("Prices by channel", "ລາຄາຕາມຊ່ອງທາງ")}</h3>
          <Table head={[tr("Room type", "ປະເພດຫ້ອງ"), tr("Base", "ພື້ນຖານ"), ...otas.map((o) => o.name)]}>
            {st?.types.map((t) => (
              <tr key={t.id}>
                <td><b>{t.name}</b></td>
                <td className="mono">{lak(t.base_rate)}</td>
                {otas.map((o) => {
                  const p = t.plans.find((x) => x.source === o.name);
                  return <td key={o.id} className="mono">{p ? lak(p.price) : <span className="hint">{tr("base", "ພື້ນຖານ")}</span>}</td>;
                })}
              </tr>
            ))}
          </Table>
          <p className="hint" style={{ marginTop: 8 }}>
            {tr("Set a channel's price under ", "ຕັ້ງລາຄາຊ່ອງທາງໃນ ")}<Link href="/front-office/rates">{tr("Room types & rates", "ປະເພດຫ້ອງ ແລະ ລາຄາ")}</Link>{tr(" (a price header with that source).", " (ຫົວລາຄາທີ່ມີແຫຼ່ງນັ້ນ).")}
          </p>
        </div>
      </DataState>
    </div>
  );
}
