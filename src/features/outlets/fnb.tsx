"use client";

import { useState } from "react";
import { EmptyRow, StatusTag, Table, Tag, useDialogs } from "@/components/ui";
import { photoSrc } from "@/components/ui/Avatar";
import { tr } from "@/lib/i18n";
import { useMgrOutlets, useSignRequest, type OtherRequest } from "@/features/outlets/api";
import { useStations } from "@/features/admin/api";

export const stationLabel = (s: string) => ({ Hot: tr("Hot kitchen", "ຄົວຮ້ອນ"), Cold: tr("Cold kitchen", "ຄົວເຢັນ"), Bar: tr("Bar", "ບາ"), None: tr("No kitchen (retail)", "ບໍ່ຜ່ານຄົວ (ຂາຍຍ່ອຍ)") })[s] ?? s;
export const STATIONS = ["Hot", "Cold", "Bar"] as const;

/** the kitchen stations a menu item can print at: built-in + the ones added in Admin → Setup (for one outlet, or all) */
export function useStationOptions() {
  const q = useStations();
  const list = q.data ?? STATIONS.map((code) => ({ code, name: code, name_lo: code, outlet_id: null as string | null }));
  const label = (code: string) => {
    const st = list.find((x) => x.code === code);
    return st && !["Hot", "Cold", "Bar"].includes(code) ? tr(st.name, st.name_lo || st.name) : stationLabel(code);
  };
  const forOutlet = (outlet?: string | null) => list.filter((x) => !x.outlet_id || !outlet || x.outlet_id === outlet).map((x) => x.code);
  return { label, forOutlet };
}

const ROLE_KEY: Record<string, [string, string]> = {
  hod: ["HOD", "ຫົວໜ້າພະແນກ"], gm: ["GM", "GM"], coo: ["COO", "COO"], ceo: ["CEO", "CEO"], owner: ["Owner", "ເຈົ້າຂອງ"], admin: ["Admin", "ແອັດມິນ"],
};
export const signerLabel = (k: string) => (ROLE_KEY[k] ? tr(ROLE_KEY[k][0], ROLE_KEY[k][1]) : k.toUpperCase());

const TYPE_LO: Record<string, string> = { new_menu_item: "ເມນູໃໝ່", new_menu_addon: "ຕົວເລືອກເສີມໃໝ່", recipe_change: "ປ່ຽນສູດອາຫານ", new_table: "ໂຕະໃໝ່" };
export const requestLabel = (r: OtherRequest) => tr(r.label, TYPE_LO[r.type] ?? r.label);

/** Food cost colour: green under 28%, gold 28–35%, red above 35% (v249). */
export const fcTone = (pct: number) => (pct > 35 ? "c-clay" : pct > 28 ? "c-gold" : "c-moss");

export function MenuThumb({ url, size = 44 }: { url: string; size?: number }) {
  const src = photoSrc(url);
  if (!src) return <span className="menu-thumb empty" style={{ width: size, height: size }} aria-hidden>🍽</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="menu-thumb" src={src} alt="" style={{ width: size, height: size }} />;
}

export function OutletFilter({ value, onChange, allLabel }: { value: string; onChange: (v: string) => void; allLabel?: string }) {
  const outlets = useMgrOutlets();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {allLabel !== undefined && <option value="">{allLabel}</option>}
      {(outlets.data ?? []).map((o) => (
        <option key={o.id} value={o.id}>{o.name}{o.property ? ` · ${o.property}` : ""}</option>
      ))}
    </select>
  );
}

/**
 * Requests sent for approval (v249 OTHER_REQ): who still has to sign, the status,
 * and Approve / Deny for whoever may sign now (HOD, GM, COO, CEO per the rule).
 */
export function RequestsTable({ rows, showType = true, signBase }: { rows: OtherRequest[]; showType?: boolean; signBase?: string }) {
  const dlg = useDialogs();
  const sign = useSignRequest(signBase);
  const [busy, setBusy] = useState("");
  async function decide(r: OtherRequest, approve: boolean) {
    setBusy(r.id);
    try {
      const res = await sign.mutateAsync({ id: r.id, approve });
      if (!approve) dlg.success(tr("Denied", "ປະຕິເສດແລ້ວ"), r.target);
      else if (res.status === "approved") dlg.success(tr(`${r.target} approved`, `ອະນຸມັດ ${r.target} ແລ້ວ`), tr("It applies now.", "ມີຜົນທັນທີ."));
      else dlg.success(tr("Signed — waiting for the other approver(s)", "ເຊັນແລ້ວ — ລໍຖ້າຜູ້ອະນຸມັດຄົນອື່ນ"));
    } catch (e) {
      dlg.error(tr("Could not sign", "ເຊັນບໍ່ໄດ້"), e);
    } finally {
      setBusy("");
    }
  }
  const cols = showType ? 7 : 6;
  return (
    <Table head={[tr("Item", "ລາຍການ"), ...(showType ? [tr("Type", "ປະເພດ")] : []), tr("Change requested", "ສິ່ງທີ່ຂໍ"), tr("Submitted by", "ສົ່ງໂດຍ"), tr("Signatures", "ລາຍເຊັນ"), tr("Status", "ສະຖານະ"), ""]}>
      {rows.length === 0 && <EmptyRow cols={cols}>{tr("Nothing has been submitted for approval yet.", "ຍັງບໍ່ມີຫຍັງສົ່ງຂໍອະນຸມັດ.")}</EmptyRow>}
      {rows.map((r) => {
        const signed = new Set(r.signs.map((s) => s.role));
        return (
          <tr key={r.id}>
            <td><b>{r.target}</b></td>
            {showType && <td>{requestLabel(r)}</td>}
            <td className="hint-cell">{r.change}</td>
            <td>{r.requested_by}<div className="hint">{r.requested_at}</div></td>
            <td>
              <div className="chip-row">
                {r.roles.map((k) => (
                  <Tag key={k} kind={signed.has(k) ? "ok" : "muted"}>{signerLabel(k)}{signed.has(k) ? " ✓" : ""}</Tag>
                ))}
                {r.mode === "any" && r.roles.length > 1 && <span className="hint">{tr("any one", "ຄົນໃດຄົນໜຶ່ງ")}</span>}
              </div>
            </td>
            <td>
              <StatusTag status={r.status} />
              {r.status !== "pending" && r.reviewed_by && <div className="hint">{r.reviewed_by}{r.reviewed_at ? ` · ${r.reviewed_at}` : ""}</div>}
            </td>
            <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
              {r.sign_as ? (
                <>
                  <button type="button" className="mini-btn danger" disabled={busy === r.id} onClick={() => decide(r, false)}>{tr("Deny", "ປະຕິເສດ")}</button>{" "}
                  <button type="button" className="mini-btn primary" disabled={busy === r.id} onClick={() => decide(r, true)}>
                    {tr("Approve", "ອະນຸມັດ")} ({signerLabel(r.sign_as)})
                  </button>
                </>
              ) : r.status === "pending" ? (
                <span className="hint">{tr("Waiting for sign-off", "ລໍຖ້າເຊັນ")}</span>
              ) : null}
            </td>
          </tr>
        );
      })}
    </Table>
  );
}
