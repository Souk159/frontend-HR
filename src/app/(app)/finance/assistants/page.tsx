"use client";

import { DataState, EmptyRow, Lede, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { useAssistants, useSaveAssistant, type Assistant } from "@/features/finance/api";

type Page = "assets" | "costs" | "projects";

/** v249 Assistant access: add-only pages per Accountant Assistant (they never see history or edit saved records). */
export default function AssistantsPage() {
  const list = useAssistants();
  const save = useSaveAssistant();
  const dlg = useDialogs();
  async function toggle(a: Assistant, page: Page, on: boolean) {
    try {
      await save.mutateAsync({ id: a.user_id, ...a.pages, [page]: on });
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  const pages: [Page, string][] = [
    ["assets", tr("Asset register", "ທະບຽນຊັບສິນ")],
    ["costs", tr("Cost entry", "ບັນທຶກຕົ້ນທຶນ")],
    ["projects", tr("Project cost", "ຕົ້ນທຶນໂຄງການ")],
  ];
  return (
    <div className="subview">
      <Lede>
        {tr(
          "Give accountant assistants add-only access to specific pages. They can save new entries but never see history or edit saved records. Assistant accounts are made in Accounts with the role “Accountant Assistant”.",
          "ໃຫ້ຜູ້ຊ່ວຍບັນຊີ ເພີ່ມຂໍ້ມູນໄດ້ສະເພາະບາງໜ້າ. ບັນທຶກໃໝ່ໄດ້ ແຕ່ບໍ່ເຫັນປະຫວັດ ແລະ ແກ້ຂໍ້ມູນທີ່ບັນທຶກແລ້ວບໍ່ໄດ້. ບັນຊີຜູ້ຊ່ວຍ ສ້າງຢູ່ໜ້າບັນຊີຜູ້ໃຊ້ ດ້ວຍບົດບາດ “ຜູ້ຊ່ວຍບັນຊີ”.",
        )}
      </Lede>
      <DataState loading={list.isLoading} error={list.error}>
        <Table head={[tr("Assistant", "ຜູ້ຊ່ວຍ"), ...pages.map(([, l]) => l)]}>
          {(list.data ?? []).length === 0 && <EmptyRow cols={4}>{tr("No Accountant Assistant account yet.", "ຍັງບໍ່ມີບັນຊີຜູ້ຊ່ວຍບັນຊີ.")}</EmptyRow>}
          {(list.data ?? []).map((a) => (
            <tr key={a.user_id} style={!a.is_active ? { opacity: 0.55 } : undefined}>
              <td><b>{a.full_name || a.username}</b><div className="hint">{a.username}</div></td>
              {pages.map(([p]) => (
                <td key={p}>
                  <input type="checkbox" className="fin-switch" checked={a.pages[p]} disabled={save.isPending} onChange={(e) => toggle(a, p, e.target.checked)} />
                </td>
              ))}
            </tr>
          ))}
        </Table>
      </DataState>
    </div>
  );
}
