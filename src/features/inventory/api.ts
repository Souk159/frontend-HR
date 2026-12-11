"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, api } from "@/lib/api";

// ── Types (backend: internal/handlers/inv) ────────────────────────────────────

export type InvOutlet = { id: string; name: string; is_store: boolean; department: string; property_id: string; property: string };
export type InvItem = {
  id: string; name: string; name_lo: string; unit: string; barcode: string; category: string; kind: "raw" | "goods";
  last_cost: number; default_min: number; product_id: string | null; product: string; on_hand: number;
};
export type ItemInput = { name: string; name_lo: string; unit: string; barcode: string; category: string; kind: "raw" | "goods"; last_cost: number; default_min: number };
export type StockRow = {
  item_id: string; name: string; unit: string; kind: string; category: string; outlet_id: string; outlet: string; property: string;
  qty: number; min: number; own_min: boolean; unit_cost: number; value: number; low: boolean;
};
export type DocLine = { item_id: string; name: string; unit: string; qty: number; unit_cost: number; expiry_date?: string | null };
export type Receipt = {
  id: string; no: string; supplier: string; outlet_id: string; outlet: string; date: string; plan_no: string; billed: boolean;
  note: string; by: string; at: string; lines: DocLine[]; total: number;
};
export type Send = { id: string; no: string; type: "transfer" | "direct" | "project" | "asset"; from: string; to: string; total: number; note: string; by: string; at: string; lines: DocLine[] };
export type CountRow = { item_id: string; name: string; unit: string; system: number; counted: number | null; counted_on: string | null };
export type Imbalance = {
  id: string; name: string; unit: string; outlet: string; system: number; counted: number; diff: number; value: number;
  counted_on: string; by: string; question: string; asked_by: string;
};
export type ExpiryRow = { id: string; item_id: string; name: string; unit: string; outlet_id: string; outlet: string; qty: number; expiry_date: string; days_left: number; value: number };
export type Writeoff = { id: string; date: string; name: string; unit: string; outlet: string; qty: number; kind: "damaged" | "expired" | "staff"; reason: string; value: number; staff: string; by: string };
export type CostOut = { id: string; source: "direct" | "shortfall" | "damaged" | "expired"; what: string; outlet: string; line_id: string | null; line: string; amount: number; date: string; sent_by: string; sent_at: string | null };
export type Todo = { id: string; team: boolean; text: string; done: boolean; done_by: string; by: string };
export type Move = { id: number; at: string; name: string; unit: string; outlet: string; qty: number; qty_after: number; kind: string; ref: string; note: string; by: string };
export type InvDashboard = {
  stock_value: number; items: number; low: StockRow[]; by_outlet: { outlet: string; value: number }[];
  expired: number; expiring: number; imbalance: number; costs_waiting: { count: number; amount: number };
};

const q = (params: Record<string, string | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) s.set(k, v);
  const t = s.toString();
  return t ? `?${t}` : "";
};

export const useInvOutlets = () => useQuery({ queryKey: ["inv", "outlets"], queryFn: () => api.get<InvOutlet[]>("/inv/outlets") });
export const useInvProperties = () => useQuery({ queryKey: ["inv", "properties"], queryFn: () => api.get<{ id: string; name: string }[]>("/inv/properties") });
export const useInvItems = () => useQuery({ queryKey: ["inv", "items"], queryFn: () => api.get<InvItem[]>("/inv/items") });
export const useStock = (outletId?: string) => useQuery({ queryKey: ["inv", "stock", outletId], queryFn: () => api.get<StockRow[]>(`/inv/stock${q({ outlet_id: outletId })}`) });
export const useReceipts = () => useQuery({ queryKey: ["inv", "receipts"], queryFn: () => api.get<Receipt[]>("/inv/receipts") });
export const useSends = () => useQuery({ queryKey: ["inv", "sends"], queryFn: () => api.get<Send[]>("/inv/sends") });
export const useCountSheet = (outletId: string) =>
  useQuery({ queryKey: ["inv", "counts", outletId], queryFn: () => api.get<CountRow[]>(`/inv/counts?outlet_id=${outletId}`), enabled: !!outletId });
export const useImbalance = (enabled = true) => useQuery({ queryKey: ["inv", "imbalance"], queryFn: () => api.get<Imbalance[]>("/inv/imbalance"), enabled });
export const useExpiry = (months: number) => useQuery({ queryKey: ["inv", "expiry", months], queryFn: () => api.get<ExpiryRow[]>(`/inv/expiry?months=${months}`) });
export const useWriteoffs = (kind: string) => useQuery({ queryKey: ["inv", "writeoffs", kind], queryFn: () => api.get<Writeoff[]>(`/inv/writeoffs${q({ kind })}`) });
export const useInvStaff = () => useQuery({ queryKey: ["inv", "staff"], queryFn: () => api.get<{ id: string; name: string }[]>("/inv/staff") });
export const useCostsOut = () => useQuery({ queryKey: ["inv", "costs-out"], queryFn: () => api.get<CostOut[]>("/inv/costs-out") });
export const useTodos = () => useQuery({ queryKey: ["inv", "todos"], queryFn: () => api.get<Todo[]>("/inv/todos") });
export const useMoves = (p: { item_id?: string; outlet_id?: string }) => useQuery({ queryKey: ["inv", "moves", p], queryFn: () => api.get<Move[]>(`/inv/moves${q(p)}`) });
export const useInvDashboard = () => useQuery({ queryKey: ["inv", "dashboard"], queryFn: () => api.get<InvDashboard>("/inv/dashboard") });
export const useInvStructure = () =>
  useQuery({ queryKey: ["inv", "structure"], queryFn: () => api.get<{ id: string; kind: string; title: string; lines: { id: string; name: string }[] }[]>("/inv/structure") });
export const useInvProjects = () =>
  useQuery({ queryKey: ["inv", "projects"], queryFn: () => api.get<{ projects: { id: string; name: string; status: string }[] }>("/inv/projects") });

// Every stock change moves numbers on several pages — and Finance's messages — so refresh both.
function useInvMutation<TVars, TRes = unknown>(fn: (v: TVars) => Promise<TRes>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inv"] });
      qc.invalidateQueries({ queryKey: ["fin"] });
    },
  });
}

export const useCreateStore = () => useInvMutation((property_id: string) => api.post("/inv/stores", { property_id }));
export const useCreateItem = () => useInvMutation((b: ItemInput) => api.post<{ id: string }>("/inv/items", b));
export const useUpdateItem = () => useInvMutation(({ id, ...b }: ItemInput & { id: string }) => api.patch(`/inv/items/${id}`, b));
export const useSaveMin = () => useInvMutation((b: { item_id: string; outlet_id: string; min: number | null }) => api.put("/inv/stock/min", b));
export const useCorrectStock = () => useInvMutation((b: { item_id: string; outlet_id: string; qty: number; reason: string }) => api.post("/inv/stock/correct", b));
export type ReceiveLine = { item_id?: string; new_item?: ItemInput; qty: number; unit_cost: number; expiry_date: string };
export const useCreateReceipt = () =>
  useInvMutation((b: { no: string; supplier: string; outlet_id: string; date: string; note: string; lines: ReceiveLine[] }) =>
    api.post<{ no: string; total: number; outlet: string }>("/inv/receipts", b),
  );
export const useCreateSend = () =>
  useInvMutation((b: { type: string; from_outlet: string; to_outlet?: string; project_id?: string; line_id?: string; category?: string; note: string; lines: { item_id: string; qty: number }[] }) =>
    api.post<{ no: string; total: number; to: string }>("/inv/sends", b),
  );
export const useSaveCounts = () => useInvMutation((b: { outlet_id: string; counts: { item_id: string; qty: number }[] }) => api.post<{ saved: number }>("/inv/counts", b));
export const useImbalanceAction = () =>
  useInvMutation(({ id, ...b }: { id: string; action: "balance" | "ask" | "dismiss"; question?: string }) => api.post(`/inv/imbalance/${id}`, b));
export const useExpiryAction = () =>
  useInvMutation(({ id, ...b }: { id: string; action: "writeoff" | "staff"; qty: number; staff_id?: string }) => api.post(`/inv/expiry/${id}`, b));
export const useReportDamage = () =>
  useInvMutation((b: { item_id: string; outlet_id: string; qty: number; reason: string; note: string }) => api.post<{ value: number }>("/inv/damage", b));
export const useSendCostsOut = () => useInvMutation((b: { ids: string[]; lines: Record<string, string> }) => api.post<{ sent: number }>("/inv/costs-out/send", b));
export const useAddTodo = () => useInvMutation((b: { text: string; team: boolean }) => api.post("/inv/todos", b));
export const useToggleTodo = () => useInvMutation(({ id, done }: { id: string; done: boolean }) => api.patch(`/inv/todos/${id}`, { done }));
export const useDeleteTodo = () => useInvMutation((id: string) => api.del(`/inv/todos/${id}`));

// ── Procurement, purchasing, bills, orders, team notifications ──

export type PlanItem = {
  id: string; item_id: string | null; name: string; unit: string; qty: number; price: number;
  bought_at: string | null; bought_by: string; bought_qty: number | null; bought_price: number | null;
  received_at: string | null; received_by: string; recv_qty: number | null; recv_price: number | null; bill_id: string | null; bill_no: string;
};
export type Plan = {
  id: string; no: string; date: string; requested_by: string; purpose: "stock" | "project" | "asset"; project_id: string | null; project: string;
  outlet_id: string | null; outlet: string; note: string; assigned_to: string | null; assignee: string; status: "waiting" | "approved" | "rejected";
  created_by: string; items: PlanItem[]; signs: { role: string; decision: "approve" | "reject"; note: string; by: string; at: string }[];
  required: string[]; mode: string; stage: number; total: number; can_sign: boolean; editable: boolean;
};
export type PlanInput = {
  date: string; requested_by: string; purpose: string; project_id?: string | null; outlet_id?: string | null; note: string; assigned_to?: string | null;
  items: { item_id?: string | null; name: string; unit: string; qty: number; price: number }[];
};
export type Waiting = { plan_id: string; plan_no: string; purpose: string; project: string; outlet_id: string | null; item: PlanItem };
export type Billable = {
  plan_items: { id: string; plan_no: string; name: string; unit: string; qty: number; price: number; total: number; bought_at: string; bought_by: string }[];
  receipts: { id: string; no: string; supplier: string; date: string; outlet: string; items: string; total: number }[];
  next_no: string;
};
export type Bill = {
  id: string; no: string; date: string; supplier: string; items: string; total: number; pay: "cash" | "credit"; status: "paid" | "owed";
  paid_on: string | null; paid_by: string; source: string; by: string; files: { id: string; url: string; name: string; is_slip: boolean }[];
};
export type SupplierProduct = { id: string; supplier: string; name: string; unit: string; price: number };
export type Order = { id: string; no: string; supplier: string; items: { name: string; unit: string; qty: number; price: number }[]; total: number; custom: boolean; needed_on: string | null; note: string; status: string; by: string; at: string };
export type TeamNote = { id: number; message: string; link: string; at: string; read: boolean };

export const usePlans = () => useQuery({ queryKey: ["inv", "plans"], queryFn: () => api.get<{ plans: Plan[]; required: string[]; mode: string; role: string }>("/inv/plans") });
export const useNextPlanNo = () => useQuery({ queryKey: ["inv", "next-plan-no"], queryFn: () => api.get<{ no: string }>("/inv/next-plan-no") });
export const usePurchasers = () => useQuery({ queryKey: ["inv", "purchasers"], queryFn: () => api.get<{ id: string; name: string }[]>("/inv/purchasers") });
export const useWaiting = () => useQuery({ queryKey: ["inv", "waiting"], queryFn: () => api.get<Waiting[]>("/inv/waiting") });
export const useBillable = () => useQuery({ queryKey: ["inv", "billable"], queryFn: () => api.get<Billable>("/inv/billable") });
export const useBills = (p: { from?: string; to?: string; owed?: boolean } = {}, path = "/inv/bills") =>
  useQuery({ queryKey: ["inv", "bills", path, p], queryFn: () => api.get<Bill[]>(`${path}${q({ from: p.from, to: p.to, owed: p.owed ? "1" : undefined })}`) });
export const useSupplierProducts = () => useQuery({ queryKey: ["inv", "supplier-products"], queryFn: () => api.get<SupplierProduct[]>("/inv/supplier-products") });
export const useOrders = () => useQuery({ queryKey: ["inv", "orders"], queryFn: () => api.get<Order[]>("/inv/orders") });
export const useTeamNotes = (mark = false) =>
  useQuery({ queryKey: ["inv", "notifications", mark], queryFn: () => api.get<TeamNote[]>(`/inv/notifications${mark ? "?mark=1" : ""}`), refetchInterval: 60_000 });

export const useSavePlan = () => useInvMutation(({ id, ...b }: PlanInput & { id?: string }) => (id ? api.put<{ no: string }>(`/inv/plans/${id}`, b) : api.post<{ no: string }>("/inv/plans", b)));
export const useSignPlan = () => useInvMutation(({ id, ...b }: { id: string; decision: "approve" | "reject"; note: string }) => api.post<{ status: string }>(`/inv/plans/${id}/sign`, b));
export const useBuyItem = () => useInvMutation(({ id, ...b }: { id: string; qty: number; price: number }) => api.post(`/inv/plan-items/${id}/buy`, b));
export const useReceiveItem = () =>
  useInvMutation(({ id, ...b }: { id: string; qty: number; price: number; outlet_id?: string; expiry_date?: string; category?: string }) => api.post<{ value: number }>(`/inv/plan-items/${id}/receive`, b));
export const useCreateBill = () =>
  useInvMutation((b: { no: string; supplier: string; date: string; pay: "cash" | "credit"; plan_item_ids: string[]; receipt_ids: string[] }) =>
    api.post<{ id: string; no: string; total: number }>("/inv/bills", b),
  );
export const useSaveSupplierProduct = () => useInvMutation((b: { supplier: string; name: string; unit: string; price: number }) => api.post("/inv/supplier-products", b));
export const useRemoveSupplierProduct = () => useInvMutation((id: string) => api.del(`/inv/supplier-products/${id}`));
export const useCreateOrder = () =>
  useInvMutation((b: { supplier: string; items: { name: string; unit: string; qty: number; price: number }[]; custom: boolean; needed_on: string; note: string }) =>
    api.post<{ no: string; total: number }>("/inv/orders", b),
  );
export const useOrderStatus = () => useInvMutation(({ id, status }: { id: string; status: string }) => api.patch(`/inv/orders/${id}`, { status }));

/** multipart upload through the BFF (bill photos, the CFO's bank slip) */
export async function uploadForm(path: string, form: FormData) {
  const res = await fetch(`/api/v1${path}`, { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data?.error ?? `Request failed (${res.status})`, res.status);
  return data;
}
export function useUpload() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ path, form }: { path: string; form: FormData }) => uploadForm(path, form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inv"] });
      qc.invalidateQueries({ queryKey: ["fin"] });
    },
  });
}
