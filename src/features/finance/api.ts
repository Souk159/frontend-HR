"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

// ── Types (backend: internal/handlers/fin) ────────────────────────────────────

export type SectionKind = "rev" | "cogs" | "oh";
export type PLLine = { id: string; name: string; amount: number };
export type PLSection = { id: string; kind: SectionKind; title: string; group: string; related_rev: string | null; lines: PLLine[]; total: number };
export type PLTotals = { rev: number; cogs: number; oh: number; gop: number; ebitda: number; dep: number; tax: number; ebit: number; interest: number; net: number };
export type PL = { from: string; to: string; sections: PLSection[]; totals: PLTotals; unfiled: Record<string, number>; closed: boolean };

export type CostRow = {
  id: string; no: string; supplier: string; date: string; kind: "cost" | "tax" | "interest"; line_id: string | null; line: string;
  section: string; section_kind: string; description: string; qty: number; amount: number; source: string; by: string;
  property_id: string | null; property: string; closed: boolean;
};
export type RevRow = {
  id: string; date: string; line_id: string | null; line: string; section: string; description: string; amount: number;
  source: string; by: string; property_id: string | null; property: string; closed: boolean;
};
export type CostMessage = {
  id: string; source: string; cost_type: string; department: string; category: string; label: string; headcount: number;
  amount: number; status: "pending" | "booked" | "rejected"; sent_by: string; sent_at: string; processed_by: string;
  processed_at: string | null; property_id: string | null; property: string; suggest_line: string | null;
};
export type RevenueMessage = {
  id: string; source: string; department: string; outlet_id: string | null; outlet: string; from_date: string; to_date: string;
  amount: number; breakdown: Record<string, number>; status: "pending" | "booked" | "rejected"; sent_by: string; sent_at: string;
  processed_by: string; property_id: string | null; property: string; suggest_line: string | null;
};
export type Period = {
  month: string; status: "open" | "ready" | "waiting" | "closed";
  requested_by: string; requested_at: string | null; closed_by: string; closed_at: string | null;
};
export type Periods = { periods: Period[]; pending_cost_messages: number; pending_revenue_messages: number; can_sign: boolean };
export type AuditRow = { id: number; module: string; action: string; before: string; after: string; by: string; approved_by: string; at: string };
export type FinDashboard = {
  from: string; to: string; totals: PLTotals; revenue_by_section: { title: string; total: number }[];
  cost_messages: { count: number; amount: number }; revenue_messages: { count: number; amount: number };
  periods_waiting: number; last_month: string; last_month_ready: boolean;
};
export type FinProperty = { id: string; name: string };

export type CostLineInput = { kind: "cost" | "tax" | "interest"; line_id?: string | null; description: string; qty: number; amount: number };

// ── Queries ──────────────────────────────────────────────────────────────────

const q = (params: Record<string, string | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) s.set(k, v);
  const t = s.toString();
  return t ? `?${t}` : "";
};

export const finKeys = {
  all: ["fin"] as const,
  structure: ["fin", "structure"] as const,
};

export const useFinProperties = () => useQuery({ queryKey: ["fin", "properties"], queryFn: () => api.get<FinProperty[]>("/fin/properties"), staleTime: 10 * 60_000 });
export const useStructure = () => useQuery({ queryKey: finKeys.structure, queryFn: () => api.get<PLSection[]>("/fin/structure") });
export const usePL = (p: { month?: string; from?: string; to?: string; property_id?: string }) =>
  useQuery({ queryKey: ["fin", "pl", p], queryFn: () => api.get<PL>(`/fin/pl${q(p)}`) });
export const useFinDashboard = (month: string, property_id?: string) =>
  useQuery({ queryKey: ["fin", "dashboard", month, property_id], queryFn: () => api.get<FinDashboard>(`/fin/dashboard${q({ month, property_id })}`) });
export const useCosts = (p: { month?: string; from?: string; to?: string; q?: string; property_id?: string }, enabled = true) =>
  useQuery({ queryKey: ["fin", "costs", p], queryFn: () => api.get<CostRow[]>(`/fin/costs${q(p)}`), enabled });
export const useRevenue = (p: { month?: string; from?: string; to?: string; property_id?: string }, enabled = true) =>
  useQuery({ queryKey: ["fin", "revenue", p], queryFn: () => api.get<RevRow[]>(`/fin/revenue${q(p)}`), enabled });
export const useCostMessages = (all = false, enabled = true) =>
  useQuery({ queryKey: ["fin", "cost-messages", all], queryFn: () => api.get<CostMessage[]>(`/fin/cost-messages${all ? "?status=all" : ""}`), enabled });
export const useRevenueMessages = (all = false, enabled = true) =>
  useQuery({ queryKey: ["fin", "revenue-messages", all], queryFn: () => api.get<RevenueMessage[]>(`/fin/revenue-messages${all ? "?status=all" : ""}`), enabled });
export const usePeriods = (enabled = true) => useQuery({ queryKey: ["fin", "periods"], queryFn: () => api.get<Periods>("/fin/periods"), enabled });
export const useFinAudit = () => useQuery({ queryKey: ["fin", "audit"], queryFn: () => api.get<AuditRow[]>("/fin/audit") });
export const useNextNo = (kind: "cost" | "project") => useQuery({ queryKey: ["fin", "next-no", kind], queryFn: () => api.get<{ no: string }>(`/fin/next-no?kind=${kind}`) });

// ── Mutations (everything in Finance refreshes together: one entry moves the totals everywhere) ──

function useFinMutation<TVars, TRes = unknown>(fn: (v: TVars) => Promise<TRes>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: finKeys.all }) });
}

export const useSaveCostInvoice = () =>
  useFinMutation((b: { supplier: string; date: string; property_id: string; lines: CostLineInput[] }) => api.post<{ no: string; total: number }>("/fin/costs", b));
export const useUpdateCost = () =>
  useFinMutation(({ id, ...b }: { id: string; supplier: string; date: string; description: string; qty: number; amount: number; line_id: string | null }) =>
    api.patch(`/fin/costs/${id}`, b),
  );
export const useDeleteCost = () => useFinMutation((id: string) => api.del(`/fin/costs/${id}`));
export const usePostCostMessage = () => useFinMutation(({ id, ...b }: { id: string; line_id: string; date: string }) => api.post(`/fin/cost-messages/${id}/post`, b));
export const useRejectCostMessage = () => useFinMutation(({ id, reason }: { id: string; reason: string }) => api.post(`/fin/cost-messages/${id}/reject`, { reason }));

export const useSaveRevenue = () =>
  useFinMutation((b: { line_id: string; amount: number; date: string; note: string; property_id: string }) => api.post("/fin/revenue", b));
export const useDeleteRevenue = () => useFinMutation((id: string) => api.del(`/fin/revenue/${id}`));
export const usePostRevenueMessage = () => useFinMutation(({ id, line_id }: { id: string; line_id: string }) => api.post(`/fin/revenue-messages/${id}/post`, { line_id }));
export const useRejectRevenueMessage = () => useFinMutation(({ id, reason }: { id: string; reason: string }) => api.post(`/fin/revenue-messages/${id}/reject`, { reason }));

export const useCreateSection = () => useFinMutation((b: { kind: SectionKind; title: string }) => api.post("/fin/structure/sections", b));
export const useRenameSection = () => useFinMutation(({ id, title }: { id: string; title: string }) => api.patch(`/fin/structure/sections/${id}`, { title }));
export const useCreateLine = () => useFinMutation((b: { section_id: string; name: string }) => api.post("/fin/structure/lines", b));
export const useUpdateLine = () => useFinMutation(({ id, ...b }: { id: string; name: string; section_id: string }) => api.patch(`/fin/structure/lines/${id}`, b));
export const useDeleteLine = () => useFinMutation((id: string) => api.del(`/fin/structure/lines/${id}`));

export const useRequestClose = () => useFinMutation((month: string) => api.post(`/fin/periods/${month}/request`));
export const useSignClose = () => useFinMutation((month: string) => api.post(`/fin/periods/${month}/close`));

// ── Part 2: assets, projects, sales, credit, bill requests, settings, assistants ──

export type Asset = {
  id: string; code: string; name: string; category: string; property_id: string | null; property: string; outlet_id: string | null; outlet: string;
  date: string | null; price: number; life: number; status: "in_use" | "maintenance" | "removed"; maint_note: string; maint_since: string | null;
  removed_on: string | null; removed_reason: string; monthly: number; book_value: number; by: string; created_at: string;
};
export type NewAsset = { code: string; name: string; category: string; property_id: string; outlet_id: string; date: string; qty: number; price: number; life: number };
export type FinOutlet = { id: string; name: string; property_id: string; property: string; department: string; vat_pct: number | null; sc_pct: number | null };
export type Project = { id: string; name: string; description: string; status: string; budget: number; spent: number; property_id: string | null; property: string; created_by: string };
export type ProjectCost = { id: string; no: string; supplier: string; date: string; project_id: string; project: string; description: string; qty: number; amount: number; by: string; closed: boolean };
export type Sale = {
  id: string; bill_no: string; closed_at: string; kind: "table" | "retail"; table: string; outlet: string; property: string; server: string;
  cashier: string; methods: string; company: string; total: number; service_charge: number; unpaid: number;
};
export type SaleDetail = {
  bill: { bill_no: string; outlet: string; closed_at: string; subtotal: number; discount: number; service_charge: number; vat: number; total: number; comment: string };
  items: { name: string; qty: number; price: number }[];
  payments: { method: string; currency: string; amount: number; amount_lak: number; reference: string; cashier: string; paid_at: string }[];
};
export type ProductSales = { product: string; category: string; outlets: string; qty: number; bills: number; revenue: number };
export type MethodTotal = { source: "pos" | "pms"; method: string; count: number; amount: number };
export type CreditBill = { payment_id: string; source: "pos" | "pms"; ref: string; detail: string; date: string; amount: number; currency: string; amount_cur: number };
export type CreditCompany = {
  id: string | null; name: string; contact: string; phone: string; address: string; terms_days: number; bills: CreditBill[];
  owed: number; oldest: string; days: number; overdue: boolean;
};
export type BillSnapshot = { lines?: { id: string; name: string; qty: number; price: number; status: string }[]; total?: number; status?: string; disc_pct?: number; disc_amt?: number };
export type BillRequest = {
  id: string; bill_no: string; outlet: string; table: string; kind: "edit" | "void"; reason: string; requested_by: string;
  status: "pending" | "approved" | "denied"; decided_by: string; before: BillSnapshot; after: BillSnapshot; created_at: string; decided_at: string | null;
};
export type FinSettings = {
  properties: { id: string; name: string; vat_pct: number; sc_pct: number }[];
  banks: { id: string; bank: string; account_name: string; account_number: string; use_for: string; api_status: string }[];
  fx: { currency: string; buying: number; selling: number; updated_at: string }[];
  till_fx: { day: string | null; usd: number; thb: number };
};
export type Assistant = { user_id: string; username: string; full_name: string; is_active: boolean; pages: { assets: boolean; costs: boolean; projects: boolean } };

type Range = { month?: string; from?: string; to?: string; property_id?: string; outlet_id?: string };

export const useFinOutlets = () => useQuery({ queryKey: ["fin", "outlets"], queryFn: () => api.get<FinOutlet[]>("/fin/outlets"), staleTime: 10 * 60_000 });
export const useAssets = (p: { property_id?: string; outlet_id?: string; q?: string } = {}) =>
  useQuery({ queryKey: ["fin", "assets", p], queryFn: () => api.get<Asset[]>(`/fin/assets${q(p)}`) });
export const useProjects = () => useQuery({ queryKey: ["fin", "projects"], queryFn: () => api.get<{ projects: Project[]; can_create: boolean }>("/fin/projects") });
export const useProjectCosts = (p: { project_id?: string; month?: string } = {}) =>
  useQuery({ queryKey: ["fin", "project-costs", p], queryFn: () => api.get<ProjectCost[]>(`/fin/project-costs${q(p)}`) });
export const useSales = (p: Range & { method?: string; q?: string }) => useQuery({ queryKey: ["fin", "sales", p], queryFn: () => api.get<Sale[]>(`/fin/sales${q(p)}`) });
export const useSaleDetail = (id: string | null) =>
  useQuery({ queryKey: ["fin", "sale", id], queryFn: () => api.get<SaleDetail>(`/fin/sales/${id}`), enabled: !!id });
export const useProductSales = (p: Range) => useQuery({ queryKey: ["fin", "product-sales", p], queryFn: () => api.get<ProductSales[]>(`/fin/sales/products${q(p)}`) });
export const useCashTotals = (p: Range) => useQuery({ queryKey: ["fin", "cash", p], queryFn: () => api.get<MethodTotal[]>(`/fin/cash${q(p)}`) });
export const useCredit = () => useQuery({ queryKey: ["fin", "credit"], queryFn: () => api.get<CreditCompany[]>("/fin/credit") });
export const useBillRequests = (status: string) =>
  useQuery({ queryKey: ["fin", "bill-requests", status], queryFn: () => api.get<BillRequest[]>(`/fin/bill-requests${q({ status })}`) });
export const useFinSettings = () => useQuery({ queryKey: ["fin", "settings"], queryFn: () => api.get<FinSettings>("/fin/settings") });
export const useAssistants = () => useQuery({ queryKey: ["fin", "assistants"], queryFn: () => api.get<Assistant[]>("/fin/assistants") });

export const useCreateAssets = () => useFinMutation((items: NewAsset[]) => api.post<{ saved: number; codes: string[] }>("/fin/assets", { items }));
export const useUpdateAsset = () => useFinMutation(({ id, ...b }: NewAsset & { id: string }) => api.patch(`/fin/assets/${id}`, b));
export const useAssetStatus = () =>
  useFinMutation(({ id, action, note }: { id: string; action: "maintenance" | "repaired" | "remove"; note: string }) => api.post(`/fin/assets/${id}/status`, { action, note }));
export const useCreateProject = () =>
  useFinMutation((b: { name: string; description: string; budget: number; property_id: string }) => api.post("/fin/projects", b));
export const useSaveProjectInvoice = () =>
  useFinMutation((b: { supplier: string; date: string; lines: { project_id: string; description: string; qty: number; amount: number }[] }) =>
    api.post<{ no: string; total: number }>("/fin/project-costs", b),
  );
export const useDeleteProjectCost = () => useFinMutation((id: string) => api.del(`/fin/project-costs/${id}`));
export const useSettleCredit = () =>
  useFinMutation((b: { items: { payment_id: string; source: string }[]; date: string; note: string }) => api.post<{ total: number }>("/fin/credit/settle", b));
export const useSaveCompany = () =>
  useFinMutation(({ id, ...b }: { id?: string | null; name: string; contact: string; phone: string; address: string; terms_days: number }) =>
    id ? api.patch(`/fin/credit/companies/${id}`, b) : api.post("/fin/credit/companies", b),
  );
export const useSaveTax = () =>
  useFinMutation((b: { properties: { id: string; vat_pct: number; sc_pct: number }[]; outlets: { id: string; vat_pct: number | null; sc_pct: number | null }[] }) =>
    api.put<{ changed: number }>("/fin/settings/tax", b),
  );
export const useAddBank = () => useFinMutation((b: { bank: string; account_name: string; account_number: string; use_for: string }) => api.post("/fin/settings/banks", b));
export const useRemoveBank = () => useFinMutation((id: string) => api.del(`/fin/settings/banks/${id}`));
export const useSaveFx = () => useFinMutation((rates: { currency: string; buying: number; selling: number }[]) => api.put("/fin/settings/fx", { rates }));
export const useSaveAssistant = () =>
  useFinMutation(({ id, ...b }: { id: string; assets: boolean; costs: boolean; projects: boolean }) => api.put(`/fin/assistants/${id}`, b));
