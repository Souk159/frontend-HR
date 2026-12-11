"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DataState, EmptyRow, Field, Lede, Modal, Table, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak, thisMonth, today } from "@/lib/format";
import { useWorkspaces } from "@/components/shell/WorkspaceShell";
import {
  useCostMessages,
  useCosts,
  useDeleteCost,
  useNextNo,
  usePostCostMessage,
  useRejectCostMessage,
  useSaveCostInvoice,
  useUpdateCost,
  type CostLineInput,
  type CostMessage,
  type CostRow,
} from "@/features/finance/api";
import { FixIncomeStatement, LinePicker, PropertySelect, Tabs, sourceLabel } from "@/features/finance/components";

type Tab = "new" | "msg" | "hist" | "fix";

export default function CostsPage() {
  return (
    <Suspense>
      <Costs />
    </Suspense>
  );
}

function Costs() {
  const router = useRouter();
  const asked = useSearchParams().get("tab") as Tab | null;
  const ws = useWorkspaces();
  const addOnly = !!ws.data?.workspaces.find((w) => w.id === "finance")?.add_only;
  const [tab, setTab] = useState<Tab>(asked && ["new", "msg", "hist", "fix"].includes(asked) ? asked : "new");
  const msgs = useCostMessages(false, !addOnly);
  const open = msgs.data?.length ?? 0;
  const go = (t: Tab) => {
    setTab(t);
    router.replace(t === "new" ? "/finance/costs" : `/finance/costs?tab=${t}`, { scroll: false });
  };
  const shown = addOnly ? "new" : tab;

  return (
    <div className="subview">
      <Lede>{tr("Type in a supplier invoice — one invoice, as many cost lines as you need. It goes straight into the Income Statement.", "ບັນທຶກໃບແຈ້ງໜີ້ຂອງຜູ້ສະໜອງ — ໜຶ່ງໃບ ຫຼາຍລາຍການກໍໄດ້. ເຂົ້າງົບກຳໄລຂາດທຶນທັນທີ.")}</Lede>
      {!addOnly && (
        <Tabs<Tab>
          value={tab}
          onChange={go}
          items={[
            ["new", tr("Add cost", "ເພີ່ມຕົ້ນທຶນ")],
            ["msg", <>{tr("Cost messages", "ຂໍ້ຄວາມຕົ້ນທຶນ")}{open > 0 && <span className="fin-count">{open}</span>}</>],
            ["hist", tr("Cost history", "ປະຫວັດຕົ້ນທຶນ")],
            ["fix", tr("Fix Income Statement", "ແກ້ງົບກຳໄລຂາດທຶນ")],
          ]}
        />
      )}
      {shown === "new" && <NewInvoice />}
      {shown === "msg" && <Messages />}
      {shown === "hist" && <History />}
      {shown === "fix" && <FixIncomeStatement kinds={["cogs", "oh"]} />}
    </div>
  );
}

// ── New invoice ──────────────────────────────────────────────────────────────

type Draft = CostLineInput & { label: string };
const kinds = (): [CostLineInput["kind"], string][] => [
  ["cost", tr("Cost (COGS / overhead)", "ຕົ້ນທຶນ (ຕົ້ນທຶນຂາຍ / ບໍລິຫານ)")],
  ["tax", tr("Tax", "ອາກອນ")],
  ["interest", tr("Interest", "ດອກເບ້ຍ")],
];
const kindName = (k: CostLineInput["kind"]) => kinds().find((x) => x[0] === k)![1];

function NewInvoice() {
  const dlg = useDialogs();
  const next = useNextNo("cost");
  const save = useSaveCostInvoice();
  const hist = useCosts({ month: thisMonth() });
  const [supplier, setSupplier] = useState("");
  const [date, setDate] = useState(today());
  const [prop, setProp] = useState("");
  const [kind, setKind] = useState<CostLineInput["kind"]>("cost");
  const [lineId, setLineId] = useState("");
  const [lineName, setLineName] = useState("");
  const [desc, setDesc] = useState("");
  const [qty, setQty] = useState("1");
  const [amount, setAmount] = useState("");
  const [lines, setLines] = useState<Draft[]>([]);
  const [recent, setRecent] = useState<{ no: string; text: string; amount: number; at: string }[]>([]);
  const suppliers = [...new Set((hist.data ?? []).map((c) => c.supplier).filter(Boolean))];
  const total = lines.reduce((s, l) => s + l.amount, 0);
  const amt = Number(amount);

  function addLine() {
    if (!(amt > 0) || (kind === "cost" && !lineId)) return;
    const label = kind === "cost" ? lineName : kindName(kind);
    setLines([...lines, { kind, line_id: kind === "cost" ? lineId : null, description: desc.trim(), qty: Number(qty) > 0 ? Number(qty) : 1, amount: amt, label }]);
    setDesc("");
    setQty("1");
    setAmount("");
  }

  async function submit() {
    try {
      const res = await save.mutateAsync({ supplier, date, property_id: prop, lines: lines.map((l) => ({ kind: l.kind, line_id: l.line_id, description: l.description, qty: l.qty, amount: l.amount })) });
      setRecent([{ no: res.no, text: `${supplier || tr("Unnamed supplier", "ບໍ່ລະບຸຜູ້ສະໜອງ")} — ${lines.length} ${tr("line(s)", "ລາຍການ")}`, amount: res.total, at: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) }, ...recent].slice(0, 5));
      setLines([]);
      setSupplier("");
      dlg.success(tr(`Invoice ${res.no} saved`, `ບັນທຶກໃບ ${res.no} ແລ້ວ`), tr(`${lak(res.total)} added to the Income Statement.`, `${lak(res.total)} ເຂົ້າງົບກຳໄລຂາດທຶນແລ້ວ.`));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }

  return (
    <div className="dash-grid">
      <div className="card">
        <div className="land-row">
          <Field label={tr("Invoice no.", "ເລກໃບແຈ້ງໜີ້")} hint={tr("Given when saved", "ອອກໃຫ້ຕອນບັນທຶກ")}>
            <input value={next.data?.no ?? "…"} readOnly />
          </Field>
          <Field label={tr("Supplier / payee", "ຜູ້ສະໜອງ / ຜູ້ຮັບເງິນ")} grow={2}>
            <input value={supplier} onChange={(e) => setSupplier(e.target.value)} list="fin-suppliers" placeholder={tr("e.g. Mekong Fresh Produce", "ເຊັ່ນ ຮ້ານຜັກແມ່ຂອງ")} />
            <datalist id="fin-suppliers">
              {suppliers.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </Field>
          <Field label={tr("Date", "ວັນທີ")}>
            <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </Field>
          <Field label={tr("Property", "ຣີສອດ")}>
            <PropertySelect value={prop} onChange={setProp} allLabel={tr("Where I signed in", "ຣີສອດທີ່ເຂົ້າລະບົບ")} />
          </Field>
        </div>
        <h3 className="fin-section-t">{tr("Cost lines", "ລາຍການຕົ້ນທຶນ")}</h3>
        <div className="land-row" style={{ alignItems: "flex-end" }}>
          <Field label={tr("Type", "ປະເພດ")}>
            <select value={kind} onChange={(e) => setKind(e.target.value as CostLineInput["kind"])}>
              {kinds().map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          {kind === "cost" && (
            <LinePicker
              kinds={["cogs", "oh"]}
              lineId={lineId}
              headerLabel={tr("What is this cost?", "ນີ້ແມ່ນຕົ້ນທຶນຫຍັງ?")}
              lineLabel={tr("Line (as in the Income Statement)", "ລາຍການ (ຕາມງົບກຳໄລຂາດທຶນ)")}
              onChange={(id, name) => {
                setLineId(id);
                setLineName(name);
              }}
            />
          )}
        </div>
        {/(Food|Beverage) purchase/i.test(lineName) && kind === "cost" && (
          <p className="hint c-clay">{tr("⚠ Usually recorded automatically when Inventory receives goods — check it is not entered twice.", "⚠ ປົກກະຕິ ສາງບັນທຶກໃຫ້ອັດຕະໂນມັດຕອນຮັບສິນຄ້າ — ກວດໃຫ້ແນ່ວ່າບໍ່ບັນທຶກຊ້ຳ.")}</p>
        )}
        <div className="land-row" style={{ alignItems: "flex-end" }}>
          <Field label={tr("Product / description", "ສິນຄ້າ / ລາຍລະອຽດ")} grow={2}>
            <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={tr("e.g. Electricity, November", "ເຊັ່ນ ຄ່າໄຟ ເດືອນພະຈິກ")} />
          </Field>
          <Field label={tr("Qty", "ຈຳນວນ")} style={{ maxWidth: 90 }}>
            <input type="number" min={0} value={qty} onChange={(e) => setQty(e.target.value)} />
          </Field>
          <Field label={tr("Amount (₭)", "ຈຳນວນເງິນ (₭)")}>
            <input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addLine()} placeholder="0" />
          </Field>
          <button type="button" className="add-line-btn" style={{ marginBottom: 12 }} onClick={addLine} disabled={!(amt > 0) || (kind === "cost" && !lineId)}>
            + {tr("Add line", "ເພີ່ມລາຍການ")}
          </button>
        </div>
        <Table head={[tr("Type", "ປະເພດ"), tr("Line", "ລາຍການ"), tr("Description", "ລາຍລະອຽດ"), tr("Qty", "ຈຳນວນ"), tr("Amount", "ຈຳນວນເງິນ"), ""]}>
          {lines.length === 0 && <EmptyRow cols={6}>{tr("Add the first line above.", "ເພີ່ມລາຍການທຳອິດຂ້າງເທິງ.")}</EmptyRow>}
          {lines.map((l, i) => (
            <tr key={i}>
              <td>{kindName(l.kind)}</td>
              <td>{l.kind === "cost" ? l.label : kindName(l.kind)}</td>
              <td>{l.description || "—"}</td>
              <td className="mono">{l.qty}</td>
              <td className="mono">{lak(l.amount)}</td>
              <td style={{ textAlign: "right" }}>
                <button type="button" className="mini-btn flag" onClick={() => setLines(lines.filter((_, j) => j !== i))} aria-label={tr("Remove line", "ລຶບລາຍການ")}>
                  ✕
                </button>
              </td>
            </tr>
          ))}
          {lines.length > 0 && (
            <tr className="fin-total-row">
              <td colSpan={4}>{tr("Invoice total", "ລວມໃບແຈ້ງໜີ້")}</td>
              <td className="mono">{lak(total)}</td>
              <td />
            </tr>
          )}
        </Table>
        <div className="modal-actions">
          <button type="button" className="mini-btn" onClick={() => setLines([])} disabled={!lines.length}>
            {tr("Clear", "ລ້າງ")}
          </button>
          <button type="button" className="submit-btn" onClick={submit} disabled={!lines.length || save.isPending}>
            {tr("Save invoice", "ບັນທຶກໃບແຈ້ງໜີ້")}
          </button>
        </div>
      </div>
      <div className="card">
        <h3 className="dash-h">{tr("Your last 5 additions", "5 ລາຍການລ່າສຸດຂອງເຈົ້າ")}</h3>
        {recent.length === 0 && <p className="empty">{tr("Nothing saved yet this session.", "ຍັງບໍ່ໄດ້ບັນທຶກຫຍັງເທື່ອ.")}</p>}
        <ul className="fin-latest">
          {recent.map((r) => (
            <li key={r.no}>
              <span className="c-soft">{r.at}</span>
              <div>
                <b>{r.no}</b>
                <span className="c-soft">{r.text}</span>
              </div>
              <span className="mono">{lak(r.amount)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ── Messages from other teams ────────────────────────────────────────────────

function Messages() {
  const [all, setAll] = useState(false);
  const msgs = useCostMessages(all);
  const [posting, setPosting] = useState<CostMessage | null>(null);
  const reject = useRejectCostMessage();
  const dlg = useDialogs();

  async function doReject(m: CostMessage) {
    const reason = window.prompt(tr("Why is it rejected? (the sender sees this in the audit log)", "ເປັນຫຍັງຈຶ່ງປະຕິເສດ? (ບັນທຶກໄວ້ໃນບັນທຶກກວດສອບ)"), "");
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
          "Costs recorded by other teams — HR when payroll or part-time is sent, Inventory when goods are used or written off. Individual salaries are never shown, only department totals. Check the header and line, then add it.",
          "ຕົ້ນທຶນທີ່ທີມອື່ນສົ່ງມາ — HR ຕອນສົ່ງເງິນເດືອນ ຫຼື ພາທາມ, ສາງ ຕອນໃຊ້ ຫຼື ຕັດສິນຄ້າ. ບໍ່ສະແດງເງິນເດືອນລາຍຄົນ ມີແຕ່ຍອດລວມພະແນກ. ກວດຫົວຂໍ້ ແລະ ລາຍການ ແລ້ວກົດບັນທຶກ.",
        )}
      </p>
      <label className="fin-check">
        <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> {tr("Show added and rejected too", "ສະແດງອັນທີ່ບັນທຶກ ແລະ ປະຕິເສດແລ້ວນຳ")}
      </label>
      <DataState loading={msgs.isLoading} error={msgs.error}>
        <Table head={[tr("From", "ຈາກ"), tr("What", "ລາຍການ"), tr("Property", "ຣີສອດ"), tr("Sent", "ສົ່ງເມື່ອ"), tr("Amount", "ຈຳນວນເງິນ"), ""]}>
          {(msgs.data ?? []).length === 0 && <EmptyRow cols={6}>{tr("No cost messages waiting.", "ບໍ່ມີຂໍ້ຄວາມຕົ້ນທຶນລໍຖ້າ.")}</EmptyRow>}
          {(msgs.data ?? []).map((m) => (
            <tr key={m.id}>
              <td>
                {sourceLabel(m.source)}
                <div className="hint">{m.sent_by}</div>
              </td>
              <td>
                {m.label}
                <div className="hint">
                  {m.department} · {m.category}
                  {m.headcount > 0 && ` · ${m.headcount} ${tr("people", "ຄົນ")}`}
                </div>
              </td>
              <td>{m.property || "—"}</td>
              <td>{fmtDate(m.sent_at.slice(0, 10))}</td>
              <td className="mono">{lak(m.amount)}</td>
              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                {m.status === "pending" ? (
                  <>
                    <button type="button" className="submit-btn" onClick={() => setPosting(m)}>
                      {tr("Add", "ບັນທຶກ")}
                    </button>{" "}
                    <button type="button" className="mini-btn flag" onClick={() => doReject(m)}>
                      {tr("Reject", "ປະຕິເສດ")}
                    </button>
                  </>
                ) : m.status === "booked" ? (
                  <span className="tag-ok">{tr("Added to Income Statement", "ເຂົ້າງົບກຳໄລຂາດທຶນແລ້ວ")}</span>
                ) : (
                  <span className="tag-low">{tr("Rejected", "ປະຕິເສດແລ້ວ")}</span>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </DataState>
      <Modal wide open={!!posting} onClose={() => setPosting(null)} title={posting ? tr(`Confirm — ${posting.label}`, `ຢືນຢັນ — ${posting.label}`) : ""}>
        {posting && <PostMessage key={posting.id} m={posting} onDone={() => setPosting(null)} />}
      </Modal>
    </>
  );
}

function PostMessage({ m, onDone }: { m: CostMessage; onDone: () => void }) {
  const dlg = useDialogs();
  const post = usePostCostMessage();
  const [lineId, setLineId] = useState(m.suggest_line ?? "");
  const [date, setDate] = useState(today());
  async function save() {
    try {
      await post.mutateAsync({ id: m.id, line_id: lineId, date });
      onDone();
      dlg.success(tr("Added", "ບັນທຶກແລ້ວ"), tr(`${lak(m.amount)} added to the Income Statement.`, `${lak(m.amount)} ເຂົ້າງົບກຳໄລຂາດທຶນແລ້ວ.`));
    } catch (e) {
      dlg.error(tr("Could not add", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <p className="hint" style={{ marginTop: 0 }}>
        {sourceLabel(m.source)} · {fmtDate(m.sent_at.slice(0, 10))} · <b>{lak(m.amount)}</b>
      </p>
      <LinePicker kinds={["cogs", "oh"]} lineId={lineId} onChange={setLineId} headerLabel={tr("This is a cost — under which header?", "ນີ້ແມ່ນຕົ້ນທຶນ — ຢູ່ຫົວຂໍ້ໃດ?")} />
      <Field label={tr("Date in the books", "ວັນທີລົງບັນຊີ")} hint={tr("The month it counts in — e.g. the payroll month's last day.", "ເດືອນທີ່ຈະນັບ — ເຊັ່ນ ວັນສຸດທ້າຍຂອງເດືອນເງິນເດືອນ.")}>
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
      </Field>
      <p className="hint">{tr("Change the header or line if it was sent under the wrong one — the choices match Fix Income Statement. To add a brand new line, create it there first.", "ປ່ຽນຫົວຂໍ້ ຫຼື ລາຍການໄດ້ ຖ້າສົ່ງມາຜິດ — ຕົວເລືອກຕົງກັບ ແກ້ງົບກຳໄລຂາດທຶນ. ຖ້າຕ້ອງການລາຍການໃໝ່ ໃຫ້ສ້າງຢູ່ນັ້ນກ່ອນ.")}</p>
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

// ── History ──────────────────────────────────────────────────────────────────

function History() {
  const [month, setMonth] = useState(thisMonth());
  const [q, setQ] = useState("");
  const [prop, setProp] = useState("");
  const list = useCosts({ month, q: q.trim() || undefined, property_id: prop || undefined });
  const del = useDeleteCost();
  const dlg = useDialogs();
  const [editing, setEditing] = useState<CostRow | null>(null);
  const total = (list.data ?? []).reduce((s, c) => s + c.amount, 0);

  async function remove(c: CostRow) {
    if (!window.confirm(tr(`Delete ${c.no} — ${c.line} · ${lak(c.amount)}? It comes off the Income Statement and the deletion is logged for the GM / COO.`, `ລຶບ ${c.no} — ${c.line} · ${lak(c.amount)}? ຈະອອກຈາກງົບກຳໄລຂາດທຶນ ແລະ ບັນທຶກໃຫ້ GM / COO ເຫັນ.`))) return;
    try {
      await del.mutateAsync(c.id);
    } catch (e) {
      dlg.error(tr("Could not delete", "ລຶບບໍ່ໄດ້"), e);
    }
  }

  return (
    <>
      <p className="lede">{tr("Edits and deletions here go to the GM / COO audit log automatically. A closed month can't be changed.", "ການແກ້ໄຂ ແລະ ການລຶບ ຈະບັນທຶກໃຫ້ GM / COO ເຫັນອັດຕະໂນມັດ. ເດືອນທີ່ປິດແລ້ວ ແກ້ບໍ່ໄດ້.")}</p>
      <div className="land-row">
        <Field label={tr("Month", "ເດືອນ")}>
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </Field>
        <Field label={tr("Property", "ຣີສອດ")}>
          <PropertySelect value={prop} onChange={setProp} />
        </Field>
        <Field label={tr("Search", "ຊອກຫາ")} grow={2}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Invoice, supplier, line…", "ເລກໃບ, ຜູ້ສະໜອງ, ລາຍການ…")} />
        </Field>
      </div>
      <DataState loading={list.isLoading} error={list.error}>
        <Table head={[tr("Date", "ວັນທີ"), tr("Invoice", "ເລກໃບ"), tr("Supplier", "ຜູ້ສະໜອງ"), tr("Line", "ລາຍການ"), tr("Description", "ລາຍລະອຽດ"), tr("Qty", "ຈຳນວນ"), tr("Amount", "ຈຳນວນເງິນ"), tr("Logged by", "ບັນທຶກໂດຍ"), ""]}>
          {(list.data ?? []).length === 0 && <EmptyRow cols={9}>{tr("No costs this month.", "ເດືອນນີ້ບໍ່ມີຕົ້ນທຶນ.")}</EmptyRow>}
          {(list.data ?? []).map((c) => (
            <tr key={c.id}>
              <td style={{ whiteSpace: "nowrap" }}>{fmtDate(c.date)}</td>
              <td className="mono">{c.no}</td>
              <td>{c.supplier}</td>
              <td>
                {c.line}
                {c.section && <div className="hint">{c.section}</div>}
              </td>
              <td>{c.description || "—"}</td>
              <td className="mono">{c.qty}</td>
              <td className="mono">{lak(c.amount)}</td>
              <td>{c.by}</td>
              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                {c.closed ? (
                  <span className="tag-muted">{tr("Closed", "ປິດແລ້ວ")}</span>
                ) : (
                  <>
                    <button type="button" className="mini-btn" onClick={() => setEditing(c)}>
                      {tr("Edit", "ແກ້ໄຂ")}
                    </button>
                    <button type="button" className="mini-btn flag" onClick={() => remove(c)}>
                      {tr("Delete", "ລຶບ")}
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
          {(list.data ?? []).length > 0 && (
            <tr className="fin-total-row">
              <td colSpan={6}>{tr("Total", "ລວມ")}</td>
              <td className="mono">{lak(total)}</td>
              <td colSpan={2} />
            </tr>
          )}
        </Table>
      </DataState>
      <Modal wide open={!!editing} onClose={() => setEditing(null)} title={editing ? tr(`Edit cost — ${editing.no}`, `ແກ້ໄຂຕົ້ນທຶນ — ${editing.no}`) : ""}>
        {editing && <EditCost key={editing.id} c={editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  );
}

function EditCost({ c, onDone }: { c: CostRow; onDone: () => void }) {
  const dlg = useDialogs();
  const upd = useUpdateCost();
  const [supplier, setSupplier] = useState(c.supplier);
  const [date, setDate] = useState(c.date);
  const [desc, setDesc] = useState(c.description);
  const [qty, setQty] = useState(String(c.qty));
  const [amount, setAmount] = useState(String(c.amount));
  const [lineId, setLineId] = useState(c.line_id ?? "");
  async function save() {
    try {
      await upd.mutateAsync({ id: c.id, supplier, date, description: desc, qty: Number(qty) || 1, amount: Number(amount), line_id: c.kind === "cost" ? lineId || null : null });
      onDone();
      dlg.success(tr("Saved", "ບັນທຶກແລ້ວ"), tr("Logged for the GM / COO.", "ບັນທຶກໃຫ້ GM / COO ເຫັນແລ້ວ."));
    } catch (e) {
      dlg.error(tr("Could not save", "ບັນທຶກບໍ່ໄດ້"), e);
    }
  }
  return (
    <div className="modal-form">
      <div className="land-row">
        <Field label={tr("Supplier", "ຜູ້ສະໜອງ")} grow={2}>
          <input value={supplier} onChange={(e) => setSupplier(e.target.value)} />
        </Field>
        <Field label={tr("Date", "ວັນທີ")}>
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </Field>
      </div>
      {c.kind === "cost" && (
        <div className="land-row">
          <LinePicker kinds={["cogs", "oh"]} lineId={lineId} onChange={setLineId} />
        </div>
      )}
      <Field label={tr("Description", "ລາຍລະອຽດ")}>
        <input value={desc} onChange={(e) => setDesc(e.target.value)} />
      </Field>
      <div className="land-row">
        <Field label={tr("Qty", "ຈຳນວນ")}>
          <input type="number" value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
        <Field label={tr("Amount (₭)", "ຈຳນວນເງິນ (₭)")}>
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
      </div>
      <div className="modal-actions">
        <button type="button" className="mini-btn" onClick={onDone}>
          {tr("Cancel", "ຍົກເລີກ")}
        </button>
        <button type="button" className="submit-btn" disabled={!(Number(amount) > 0) || upd.isPending} onClick={save}>
          {tr("Save changes", "ບັນທຶກການແກ້ໄຂ")}
        </button>
      </div>
    </div>
  );
}
