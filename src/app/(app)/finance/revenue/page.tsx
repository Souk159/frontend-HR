"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak, thisMonth, today } from "@/lib/format";
import {
  useDeleteRevenue,
  usePostRevenueMessage,
  useRejectRevenueMessage,
  useRevenue,
  useRevenueMessages,
  useSaveRevenue,
  type RevRow,
  type RevenueMessage,
} from "@/features/finance/api";
import { FixIncomeStatement, LinePicker, PropertySelect, Tabs, sourceLabel } from "@/features/finance/components";

type Tab = "new" | "msg" | "hist" | "fix";

export default function RevenuePage() {
  return (
    <Suspense>
      <Revenue />
    </Suspense>
  );
}

function Revenue() {
  const router = useRouter();
  const asked = useSearchParams().get("tab") as Tab | null;
  const [tab, setTab] = useState<Tab>(asked && ["new", "msg", "hist", "fix"].includes(asked) ? asked : "new");
  const msgs = useRevenueMessages(false);
  const open = msgs.data?.length ?? 0;
  const go = (t: Tab) => {
    setTab(t);
    router.replace(t === "new" ? "/finance/revenue" : `/finance/revenue?tab=${t}`, { scroll: false });
  };
  return (
    <div className="subview">
      <Lede>
        {tr(
          "For revenue that doesn't come through the tills — e.g. travel agency transfers or the water factory. Till sales arrive as revenue messages from the Cashier Manager, F&B Manager and Front Office.",
          "ສຳລັບລາຍຮັບທີ່ບໍ່ຜ່ານເຄື່ອງຂາຍ — ເຊັ່ນ ເງິນໂອນຈາກບໍລິສັດທ່ອງທ່ຽວ ຫຼື ໂຮງງານນ້ຳ. ລາຍຮັບຈາກເຄື່ອງຂາຍ ຈະມາເປັນຂໍ້ຄວາມລາຍຮັບ ຈາກຫົວໜ້າແຄັດເຊຍ, F&B ແລະ ພະແນກຕ້ອນຮັບ.",
        )}
      </Lede>
      <Tabs<Tab>
        value={tab}
        onChange={go}
        items={[
          ["new", tr("Add revenue", "ເພີ່ມລາຍຮັບ")],
          ["msg", <>{tr("Revenue messages", "ຂໍ້ຄວາມລາຍຮັບ")}{open > 0 && <span className="fin-count">{open}</span>}</>],
          ["hist", tr("Revenue history", "ປະຫວັດລາຍຮັບ")],
          ["fix", tr("Fix Income Statement", "ແກ້ງົບກຳໄລຂາດທຶນ")],
        ]}
      />
      {tab === "new" && <NewRevenue />}
      {tab === "msg" && <Messages />}
      {tab === "hist" && <History />}
      {tab === "fix" && <FixIncomeStatement kinds={["rev"]} />}
    </div>
  );
}

function NewRevenue() {
  const dlg = useDialogs();
  const save = useSaveRevenue();
  const [lineId, setLineId] = useState("");
  const [lineName, setLineName] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const [prop, setProp] = useState("");
  const [recent, setRecent] = useState<{ key: number; text: string; amount: number; at: string }[]>([]);
  const amt = Number(amount);

  async function submit() {
    try {
      await save.mutateAsync({ line_id: lineId, amount: amt, date, note, property_id: prop });
      setRecent([{ key: Date.now(), text: `${lineName}${note ? ` — ${note}` : ""}`, amount: amt, at: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) }, ...recent].slice(0, 5));
      setAmount("");
      setNote("");
      dlg.success(tr("Added", "ບັນທຶກແລ້ວ"), tr(`${lak(amt)} added to ${lineName}.`, `${lak(amt)} ເຂົ້າ ${lineName} ແລ້ວ.`));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }

  return (
    <div className="dash-grid">
      <div className="card">
        <p className="hint" style={{ marginTop: 0 }}>
          {tr("Pick from what's already set up in the Income Statement — a new stream or header is added in Fix Income Statement.", "ເລືອກຈາກທີ່ມີໃນງົບກຳໄລຂາດທຶນ — ລາຍຮັບ ຫຼື ຫົວຂໍ້ໃໝ່ ເພີ່ມຢູ່ ແກ້ງົບກຳໄລຂາດທຶນ.")}
        </p>
        <div className="land-row">
          <LinePicker
            kinds={["rev"]}
            lineId={lineId}
            headerLabel={tr("Department", "ພະແນກ")}
            lineLabel={tr("Revenue stream", "ປະເພດລາຍຮັບ")}
            onChange={(id, name) => {
              setLineId(id);
              setLineName(name);
            }}
          />
        </div>
        <div className="land-row">
          <Field label={tr("Amount (₭)", "ຈຳນວນເງິນ (₭)")}>
            <input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={tr("e.g. 2500000", "ເຊັ່ນ 2500000")} />
          </Field>
          <Field label={tr("Date", "ວັນທີ")}>
            <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </Field>
          <Field label={tr("Property", "ຣີສອດ")}>
            <PropertySelect value={prop} onChange={setProp} allLabel={tr("Where I signed in", "ຣີສອດທີ່ເຂົ້າລະບົບ")} />
          </Field>
        </div>
        <Field label={tr("Note", "ໝາຍເຫດ")}>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr("Who paid, what for", "ໃຜຈ່າຍ, ຈ່າຍຫຍັງ")} />
        </Field>
        <div className="modal-actions">
          <button type="button" className="submit-btn" disabled={!lineId || !(amt > 0) || save.isPending} onClick={submit}>
            {tr("Add to Income Statement", "ບັນທຶກເຂົ້າງົບກຳໄລຂາດທຶນ")}
          </button>
        </div>
      </div>
      <div className="card">
        <h3 className="dash-h">{tr("Your last 5 additions", "5 ລາຍການລ່າສຸດຂອງເຈົ້າ")}</h3>
        {recent.length === 0 && <p className="empty">{tr("Nothing saved yet this session.", "ຍັງບໍ່ໄດ້ບັນທຶກຫຍັງເທື່ອ.")}</p>}
        <ul className="fin-latest">
          {recent.map((r) => (
            <li key={r.key}>
              <span className="c-soft">{r.at}</span>
              <div>
                <b>{r.text}</b>
              </div>
              <span className="mono">{lak(r.amount)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Messages() {
  const [all, setAll] = useState(false);
  const msgs = useRevenueMessages(all);
  const reject = useRejectRevenueMessage();
  const dlg = useDialogs();
  const [posting, setPosting] = useState<RevenueMessage | null>(null);

  async function doReject(m: RevenueMessage) {
    const reason = window.prompt(tr("Why is it rejected?", "ເປັນຫຍັງຈຶ່ງປະຕິເສດ?"), "");
    if (reason === null) return;
    try {
      await reject.mutateAsync({ id: m.id, reason });
    } catch (e) {
      dlg.error(tr("Could not reject", "ປະຕິເສດບໍ່ໄດ້"), e);
    }
  }

  return (
    <>
      <p className="lede">
        {tr(
          "Revenue submitted by the Cashier Manager, F&B Manager and Front Office, by outlet and date range. Check the header and stream, then add it.",
          "ລາຍຮັບທີ່ຫົວໜ້າແຄັດເຊຍ, ຜູ້ຈັດການ F&B ແລະ ພະແນກຕ້ອນຮັບ ສົ່ງມາ ຕາມຈຸດຂາຍ ແລະ ຊ່ວງວັນທີ. ກວດຫົວຂໍ້ ແລະ ປະເພດລາຍຮັບ ແລ້ວກົດບັນທຶກ.",
        )}
      </p>
      <label className="fin-check">
        <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> {tr("Show added and rejected too", "ສະແດງອັນທີ່ບັນທຶກ ແລະ ປະຕິເສດແລ້ວນຳ")}
      </label>
      <DataState loading={msgs.isLoading} error={msgs.error}>
        <Table head={[tr("From", "ຈາກ"), tr("Outlet", "ຈຸດຂາຍ"), tr("Dates", "ຊ່ວງວັນທີ"), tr("Payment", "ການຊຳລະ"), tr("Amount", "ຈຳນວນເງິນ"), ""]}>
          {(msgs.data ?? []).length === 0 && <EmptyRow cols={6}>{tr("No revenue messages waiting.", "ບໍ່ມີຂໍ້ຄວາມລາຍຮັບລໍຖ້າ.")}</EmptyRow>}
          {(msgs.data ?? []).map((m) => (
            <tr key={m.id}>
              <td>
                {sourceLabel(m.source)}
                <div className="hint">{m.sent_by}</div>
              </td>
              <td>
                {m.outlet || m.department || "—"}
                {m.property && <div className="hint">{m.property}</div>}
              </td>
              <td style={{ whiteSpace: "nowrap" }}>
                {fmtDate(m.from_date)} → {fmtDate(m.to_date)}
              </td>
              <td className="hint">
                {Object.entries(m.breakdown ?? {})
                  .filter(([, v]) => v)
                  .map(([k, v]) => `${k} ${lak(v)}`)
                  .join(" · ") || "—"}
              </td>
              <td className="mono">{lak(m.amount)}</td>
              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                {m.status === "pending" ? (
                  <>
                    <button type="button" className="submit-btn" onClick={() => setPosting(m)}>
                      {tr("Add this revenue", "ບັນທຶກລາຍຮັບນີ້")}
                    </button>{" "}
                    <button type="button" className="mini-btn flag" onClick={() => doReject(m)}>
                      {tr("Reject", "ປະຕິເສດ")}
                    </button>
                  </>
                ) : m.status === "booked" ? (
                  <span className="tag-ok">{tr("Added", "ບັນທຶກແລ້ວ")}</span>
                ) : (
                  <span className="tag-low">{tr("Rejected", "ປະຕິເສດແລ້ວ")}</span>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </DataState>
      <Modal wide open={!!posting} onClose={() => setPosting(null)} title={posting ? tr(`Confirm — ${posting.outlet || posting.department}`, `ຢືນຢັນ — ${posting.outlet || posting.department}`) : ""}>
        {posting && <PostMessage key={posting.id} m={posting} onDone={() => setPosting(null)} />}
      </Modal>
    </>
  );
}

function PostMessage({ m, onDone }: { m: RevenueMessage; onDone: () => void }) {
  const dlg = useDialogs();
  const post = usePostRevenueMessage();
  const [lineId, setLineId] = useState(m.suggest_line ?? "");
  async function save() {
    try {
      await post.mutateAsync({ id: m.id, line_id: lineId });
      onDone();
      dlg.success(tr("Added", "ບັນທຶກແລ້ວ"), tr(`${lak(m.amount)} added to the Income Statement.`, `${lak(m.amount)} ເຂົ້າງົບກຳໄລຂາດທຶນແລ້ວ.`));
    } catch (e) {
      dlg.error(tr("Could not add", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <p className="hint" style={{ marginTop: 0 }}>
        {sourceLabel(m.source)} · {fmtDate(m.from_date)} → {fmtDate(m.to_date)} · <b>{lak(m.amount)}</b>
      </p>
      <LinePicker kinds={["rev"]} lineId={lineId} onChange={setLineId} headerLabel={tr("This is revenue — under which header?", "ນີ້ແມ່ນລາຍຮັບ — ຢູ່ຫົວຂໍ້ໃດ?")} lineLabel={tr("Revenue stream", "ປະເພດລາຍຮັບ")} />
      <p className="hint">{tr(`It counts in the month of its last day (${fmtDate(m.to_date)}).`, `ນັບເຂົ້າເດືອນຂອງວັນສຸດທ້າຍ (${fmtDate(m.to_date)}).`)}</p>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>
          {tr("Cancel", "ຍົກເລີກ")}
        </button>
        <button type="button" className="submit-btn" disabled={!lineId || post.isPending} onClick={save}>
          {tr("Add to Income Statement", "ບັນທຶກເຂົ້າງົບກຳໄລຂາດທຶນ")}
        </button>
      </div>
    </div>
  );
}

function History() {
  const [month, setMonth] = useState(thisMonth());
  const [prop, setProp] = useState("");
  const list = useRevenue({ month, property_id: prop || undefined });
  const del = useDeleteRevenue();
  const dlg = useDialogs();
  const total = (list.data ?? []).reduce((s, r) => s + r.amount, 0);

  async function remove(r: RevRow) {
    if (!window.confirm(tr(`Delete ${r.line} · ${lak(r.amount)}? Logged for the GM / COO.`, `ລຶບ ${r.line} · ${lak(r.amount)}? ຈະບັນທຶກໃຫ້ GM / COO ເຫັນ.`))) return;
    try {
      await del.mutateAsync(r.id);
    } catch (e) {
      dlg.error(tr("Could not delete", "ລຶບບໍ່ໄດ້"), e);
    }
  }

  return (
    <>
      <div className="land-row">
        <Field label={tr("Month", "ເດືອນ")}>
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </Field>
        <Field label={tr("Property", "ຣີສອດ")}>
          <PropertySelect value={prop} onChange={setProp} />
        </Field>
      </div>
      <DataState loading={list.isLoading} error={list.error}>
        <Table head={[tr("Date", "ວັນທີ"), tr("Department / source", "ພະແນກ / ທີ່ມາ"), tr("Stream", "ປະເພດລາຍຮັບ"), tr("Note", "ໝາຍເຫດ"), tr("Amount", "ຈຳນວນເງິນ"), tr("By", "ໂດຍ"), ""]}>
          {(list.data ?? []).length === 0 && <EmptyRow cols={7}>{tr("No revenue entered this month.", "ເດືອນນີ້ບໍ່ມີລາຍຮັບທີ່ບັນທຶກ.")}</EmptyRow>}
          {(list.data ?? []).map((r) => (
            <tr key={r.id}>
              <td style={{ whiteSpace: "nowrap" }}>{fmtDate(r.date)}</td>
              <td>
                {r.section || "—"}
                <div className="hint">{sourceLabel(r.source)}</div>
              </td>
              <td>{r.line}</td>
              <td>{r.description || "—"}</td>
              <td className="mono">{lak(r.amount)}</td>
              <td>{r.by}</td>
              <td style={{ textAlign: "right" }}>
                {r.closed ? (
                  <span className="tag-muted">{tr("Closed", "ປິດແລ້ວ")}</span>
                ) : (
                  <button type="button" className="mini-btn flag" onClick={() => remove(r)}>
                    {tr("Delete", "ລຶບ")}
                  </button>
                )}
              </td>
            </tr>
          ))}
          {(list.data ?? []).length > 0 && (
            <tr className="fin-total-row">
              <td colSpan={4}>{tr("Total", "ລວມ")}</td>
              <td className="mono">{lak(total)}</td>
              <td colSpan={2} />
            </tr>
          )}
        </Table>
      </DataState>
    </>
  );
}
