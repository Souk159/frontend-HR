"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { errorMessage } from "@/lib/api";
import { tr, useLang } from "@/lib/i18n";

export { Modal } from "./Modal";
export { DialogProvider, useDialogs } from "./Dialogs";
export { Avatar, photoSrc } from "./Avatar";

/** Prototype .field — uppercase label over an input/select. */
export function Field({
  label,
  children,
  hint,
  grow,
  style,
}: {
  label: ReactNode;
  children: ReactNode;
  hint?: ReactNode;
  grow?: number;
  style?: React.CSSProperties;
}) {
  return (
    <div className="field" style={{ ...(grow ? { flex: grow } : {}), ...style }}>
      <label>{label}</label>
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function SectionHead({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

export function Lede({ children }: { children: ReactNode }) {
  return <p className="lede">{children}</p>;
}

export type TagKind = "ok" | "low" | "pending" | "muted";
export function Tag({ kind, children }: { kind: TagKind; children: ReactNode }) {
  return <span className={`tag-${kind}`}>{children}</span>;
}

/** Approval status → coloured tag */
export function StatusTag({ status }: { status: string }) {
  const s = status.toLowerCase();
  if (s === "approved") return <Tag kind="ok">{tr("Approved", "ອະນຸມັດແລ້ວ")}</Tag>;
  if (s === "denied" || s === "rejected") return <Tag kind="low">{tr("Denied", "ປະຕິເສດ")}</Tag>;
  if (s === "cancelled") return <Tag kind="muted">{tr("Cancelled", "ຍົກເລີກ")}</Tag>;
  return <Tag kind="pending">{tr("Pending", "ລໍຖ້າອະນຸມັດ")}</Tag>;
}

export function Kpi({ label, value, dark }: { label: ReactNode; value: ReactNode; dark?: boolean }) {
  return (
    <div className={`kpi-card${dark ? " dark" : ""}`}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-val">{value}</div>
    </div>
  );
}

/** Loading / error / content switch used by every data view. */
export function DataState({
  loading,
  error,
  children,
}: {
  loading: boolean;
  error: unknown;
  children: ReactNode;
}) {
  const { t } = useLang();
  if (loading) return <div className="loading-bar" aria-label={t("loading")} />;
  if (error) return <div className="form-error">{errorMessage(error)}</div>;
  return <>{children}</>;
}

/** Each cell gets its column name (data-label), so on a phone a row can show as a card: "Label …… value". */
function labelCells(table: HTMLTableElement) {
  const names = Array.from(table.tHead?.rows[0]?.cells ?? []).map((th) => th.textContent?.trim() ?? "");
  for (const tb of Array.from(table.tBodies))
    for (const row of Array.from(tb.rows)) {
      let col = 0;
      for (const cell of Array.from(row.cells)) {
        const label = cell.colSpan > 1 ? "" : (names[col] ?? "");
        if (cell.getAttribute("data-label") !== label) cell.setAttribute("data-label", label);
        col += cell.colSpan;
      }
    }
}

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  const ref = useRef<HTMLTableElement>(null);
  useEffect(() => {
    const t = ref.current;
    if (!t) return;
    labelCells(t);
    const mo = new MutationObserver(() => labelCells(t));
    mo.observe(t, { childList: true, subtree: true, characterData: true });
    return () => mo.disconnect();
  }, []);
  return (
    <div className="table-wrap">
      <table ref={ref} className="inv-table cards">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function EmptyRow({ cols, children }: { cols: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={cols} className="c-soft">
        {children}
      </td>
    </tr>
  );
}
