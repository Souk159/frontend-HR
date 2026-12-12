"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, api } from "@/lib/api";
import type { BillSnapshot } from "@/features/finance/api";

// ── Types (backend: internal/handlers/mgr, till/web.go) ──

export type MgrDashboard = {
  sales_today: number; bills_today: number; open_tables: number; approvals: number; role: string;
  cash: Record<string, { count: number; amount: number }>; by_outlet: { outlet: string; total: number; bills: number }[];
};
export type Correction = {
  id: string; bill_id: string; bill_no: string; outlet: string; table: string; kind: "edit" | "void"; reason: string;
  proposed: { lines?: { id: string; qty: number }[]; disc_pct?: number | null; disc_amt?: number | null };
  requested_name: string; status: "pending" | "approved" | "denied"; decided_name: string; created_at: string; decided_at: string | null;
  bill_total: number; before: BillSnapshot; after: BillSnapshot;
};
export type BillLine = { id: string; name: string; price: number; qty: number };
export type StaffMember = { id: string; name: string; username: string; role: string; active: boolean; department: string; property: string; hr_status: string; tabs: string[]; has_pin: boolean;
  property_id: string | null; outlets: string[] /* where the PIN works; [] = every outlet of the resort */ };
export type Perf = { from: string; to: string; sales: { name: string; bills: number; revenue: number }[]; tasks: { name: string; assigned: number; done: number }[] };
export type SubmitRow = {
  outlet_id: string; outlet: string; department: string; cash: number; transfer: number; credit: number; total: number;
  items: number; bills: number; cost: number; revenue_sent: boolean; cost_sent: boolean;
};
export type CashItem = {
  id: string; source: "shift" | "frontdesk"; outlet: string; property: string; staff: string; amount: number; date: string;
  stage: "staff" | "fnb" | "to_cm" | "cm" | "handed"; fnb_by: string; cm_by: string; cm_at: string | null; handoff_id: string | null;
};
export type Handoff = { id: string; amount: number; handed_by: string; handed_at: string; counted: number | null; counted_by: string; counted_at: string | null; note: string; items: number };
export type Product = {
  id: string; name: string; name_lo: string; category_id: number; category: string; price: number; cost: number; station: string;
  outlet_id: string | null; outlet: string; barcode: string; available: boolean; includes_service_charge: boolean; item_id: string | null; on_hand: number;
};
export type ProductInput = {
  name: string; name_lo: string; category_id: number; price: number; cost: number; station: string; outlet_id: string | null; barcode: string;
  available: boolean; includes_service_charge: boolean; keep_stock: boolean; unit: string; receive?: { outlet_id: string; qty: number; expiry_date: string } | null;
};

const q = (p: Record<string, string | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v) s.set(k, v);
  const t = s.toString();
  return t ? `?${t}` : "";
};

export const useMgrDashboard = () => useQuery({ queryKey: ["mgr", "dashboard"], queryFn: () => api.get<MgrDashboard>("/mgr/dashboard"), refetchInterval: 60_000 });
export const useCorrections = (all: boolean) => useQuery({ queryKey: ["mgr", "corrections", all], queryFn: () => api.get<Correction[]>(`/mgr/corrections${all ? "?status=all" : ""}`) });
export const useBillLines = (id: string | null) => useQuery({ queryKey: ["mgr", "bill-lines", id], queryFn: () => api.get<BillLine[]>(`/mgr/bills/${id}/lines`), enabled: !!id });
export const useMgrStaff = () => useQuery({ queryKey: ["mgr", "staff"], queryFn: () => api.get<{ staff: StaffMember[]; tabs: string[] }>("/mgr/staff") });
export const usePerf = (from: string, to: string) => useQuery({ queryKey: ["mgr", "perf", from, to], queryFn: () => api.get<Perf>(`/mgr/performance${q({ from, to })}`) });
export const useSubmitSheet = (from: string, to: string) =>
  useQuery({ queryKey: ["mgr", "submit", from, to], queryFn: () => api.get<{ from: string; to: string; outlets: SubmitRow[] }>(`/mgr/submit${q({ from, to })}`) });
export const useCashChain = () => useQuery({ queryKey: ["mgr", "cash"], queryFn: () => api.get<{ items: CashItem[]; handoffs: Handoff[]; role: string }>("/mgr/cash") });
export const useCfoCash = () => useQuery({ queryKey: ["fin", "cfo-cash"], queryFn: () => api.get<Handoff[]>("/fin/cfo/cash") });
export const useProducts = (search: string) => useQuery({ queryKey: ["mgr", "products", search], queryFn: () => api.get<Product[]>(`/mgr/products${q({ q: search || undefined })}`) });
export const useCategories = () => useQuery({ queryKey: ["mgr", "categories"], queryFn: () => api.get<{ id: number; name: string; name_lo: string }[]>("/mgr/categories") });
export const useMgrOutlets = () =>
  useQuery({ queryKey: ["mgr", "outlets"], queryFn: () => api.get<{ id: string; name: string; property_id: string; property: string; department: string; is_store: boolean }[]>("/mgr/outlets") });
export const useMgrHistory = () =>
  useQuery({ queryKey: ["mgr", "history"], queryFn: () => api.get<{ id: number; action: string; before: string; after: string; by: string; at: string }[]>("/mgr/history") });

function useMgrMutation<TVars, TRes = unknown>(fn: (v: TVars) => Promise<TRes>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["mgr"] });
      qc.invalidateQueries({ queryKey: ["fin"] });
      qc.invalidateQueries({ queryKey: ["inv"] });
    },
  });
}

export const useDecideCorrection = () =>
  useMgrMutation(({ id, ...b }: { id: string; decision: "approved" | "denied"; proposed?: { lines: { id: string; qty: number }[] } }) => api.post(`/mgr/corrections/${id}/decide`, b));
export const useSaveStaff = () => useMgrMutation(({ id, ...b }: { id: string; active?: boolean; tabs?: string[]; outlets?: string[] }) => api.put(`/mgr/staff/${id}`, b));
export const useSubmit = () => useMgrMutation((b: { kind: "revenue" | "cost"; from: string; to: string; outlet_ids: string[] }) => api.post<{ sent: number }>("/mgr/submit", b));
export const useCashMove = () => useMgrMutation((b: { ids: string[]; action: "fnb_accept" | "fnb_send" | "cm_accept" }) => api.post<{ moved: number; total: number }>("/mgr/cash/move", b));
export const useCashHandoff = () => useMgrMutation(() => api.post<{ amount: number }>("/mgr/cash/handoff"));
export const useCfoCount = () => useMgrMutation(({ id, ...b }: { id: string; counted: number; note: string }) => api.post<{ difference: number }>(`/fin/cfo/cash/${id}`, b));
export const useSaveProduct = () => useMgrMutation(({ id, ...b }: ProductInput & { id?: string }) => (id ? api.put<{ id: string }>(`/mgr/products/${id}`, b) : api.post<{ id: string }>("/mgr/products", b)));
export const useAddCategory = () => useMgrMutation((b: { name: string; name_lo: string }) => api.post<{ id: number }>("/mgr/categories", b));
export const newBarcode = () => api.get<{ barcode: string }>("/mgr/barcode");

// ── F&B Manager (backend: internal/handlers/mgr/fnb.go, other.go) ──

export type MenuItem = {
  id: string; name: string; name_lo: string; category_id: number; category: string; price: number; cost: number; recipe_cost: number; has_recipe: boolean;
  station: string; outlet_id: string | null; outlet: string; image_url: string; available: boolean; stopped: boolean; on_open_table: boolean; pending_recipe: boolean;
};
export type OtherRequest = {
  id: string; dept: string; type: string; label: string; target: string; change: string; data: Record<string, unknown>; status: "pending" | "approved" | "denied";
  requested_by: string; requested_at: string; reviewed_by: string; reviewed_at: string | null; roles: string[]; mode: "any" | "all" | "none";
  signs: { role: string; by: string; at: string }[]; sign_as: string;
};
export type Addon = { id: number; name: string; price: number; outlet_id: string | null; outlet: string };
export type CatalogItem = { id: string; name: string; unit: string; cost: number; category: string };
export type RecipeLine = { item_id: string; name: string; unit: string; qty: number; cost: number };
export type EngRow = { id: string; name: string; category: string; price: number; cost: number; units: number; revenue: number; food_cost_pct: number; margin: number; class: "Star" | "Puzzle" | "Plow-horse" | "Dog" };
export type PosTable = { id: string; name: string; zone: string; seats: number; outlet_id: string; outlet: string; active: boolean; seated: boolean };
export type Todo = { id: number; title: string; kind: "team" | "zone" | "solo"; zone: string; assigned_to: string | null; assigned_name: string; done: boolean; done_by: string; created_by: string };
export type FnbDash = { covers: number; discounts: number; kitchen: Record<"new" | "prep" | "ready", string[]>; stopped: number; high_food_cost: string[]; pending_requests: number };

export const useMenu = (outlet: string) => useQuery({ queryKey: ["mgr", "menu", outlet], queryFn: () => api.get<MenuItem[]>(`/mgr/menu${q({ outlet })}`) });
export const useOtherRequests = (dept: string, all: boolean, type?: string) =>
  useQuery({ queryKey: ["mgr", "requests", dept, all, type], queryFn: () => api.get<OtherRequest[]>(`/mgr/requests${q({ dept, type, status: all ? "all" : undefined })}`) });
export const useAddons = () => useQuery({ queryKey: ["mgr", "addons"], queryFn: () => api.get<Addon[]>("/mgr/addons") });
export const useCatalog = () => useQuery({ queryKey: ["mgr", "catalog"], queryFn: () => api.get<CatalogItem[]>("/mgr/catalog") });
export const useRecipe = (id: string | null) => useQuery({ queryKey: ["mgr", "recipe", id], queryFn: () => api.get<RecipeLine[]>(`/mgr/recipes/${id}`), enabled: !!id });
export const useMenuEng = (from: string, to: string, outlet: string) =>
  useQuery({ queryKey: ["mgr", "eng", from, to, outlet], queryFn: () => api.get<{ from: string; to: string; rows: EngRow[] }>(`/mgr/menu-engineering${q({ from, to, outlet })}`) });
export const usePosTables = (outlet: string) => useQuery({ queryKey: ["mgr", "tables", outlet], queryFn: () => api.get<PosTable[]>(`/mgr/tables${q({ outlet })}`) });
export const useTodos = (date: string) =>
  useQuery({ queryKey: ["mgr", "todos", date], queryFn: () => api.get<{ date: string; property_id: string | null; tasks: Todo[]; zones: string[]; staff: { id: string; name: string }[] }>(`/mgr/todos${q({ date })}`) });
export const useFnbDash = () => useQuery({ queryKey: ["mgr", "fnb-dash"], queryFn: () => api.get<FnbDash>("/mgr/fnb-dashboard"), refetchInterval: 60_000 });

export type MenuPatch = { name?: string; category_id?: number; price?: number; station?: string; outlet_id?: string; clear_outlet?: boolean; image_url?: string; available?: boolean };
export const useEditMenu = () => useMgrMutation(({ id, ...b }: MenuPatch & { id: string }) => api.patch(`/mgr/menu/${id}`, b));
export const useDeleteMenu = () => useMgrMutation((id: string) => api.del(`/mgr/menu/${id}`));
export const useRequestMenuItem = () =>
  useMgrMutation((b: { name: string; category_id: number; price: number; station: string; outlet_id: string | null; image_url: string }) => api.post<{ status: string }>("/mgr/menu/request", b));
export const useDeleteCategory = () => useMgrMutation((id: number) => api.del(`/mgr/categories/${id}`));
export const useRequestAddon = () => useMgrMutation((b: { name: string; price: number; outlet_id: string | null }) => api.post<{ status: string }>("/mgr/addons/request", b));
export const useDeleteAddon = () => useMgrMutation((id: number) => api.del(`/mgr/addons/${id}`));
export const useRequestRecipe = () => useMgrMutation(({ id, lines }: { id: string; lines: { item_id: string; qty: number }[] }) => api.post<{ status: string }>(`/mgr/recipes/${id}/request`, { lines }));
/** base: "/mgr/requests" (managers) or "/hod/requests" (v249 My department approvals) */
export const useSignRequest = (base = "/mgr/requests") =>
  useMgrMutation(({ id, approve, note }: { id: string; approve: boolean; note?: string }) => api.post<{ status: string }>(`${base}/${id}/sign`, { approve, note }));
/** v249 hod-other: requests from my department waiting for me as Head of Department (all = my history). */
export const useHodRequests = (all: boolean) =>
  useQuery({ queryKey: ["mgr", "hod", all], queryFn: () => api.get<OtherRequest[]>(`/hod/requests${all ? "?status=all" : ""}`), refetchInterval: 60_000 });
export const useEditTable = () => useMgrMutation(({ id, ...b }: { id: string; name: string; zone: string; outlet_id: string; seats: number }) => api.put(`/mgr/tables/${id}`, b));
export const useDeleteTable = () => useMgrMutation((id: string) => api.del(`/mgr/tables/${id}`));
export const useRequestTable = () => useMgrMutation((b: { name: string; zone: string; outlet_id: string; seats: number }) => api.post<{ status: string }>("/mgr/tables/request", b));
export const useAddTodo = () => useMgrMutation((b: { title: string; kind: string; zone?: string; assigned_to?: string; date: string; property_id?: string | null }) => api.post("/mgr/todos", b));
export const useEditTodo = () => useMgrMutation(({ id, ...b }: { id: number; title?: string; done?: boolean }) => api.patch(`/mgr/todos/${id}`, b));
export const useDeleteTodo = () => useMgrMutation((id: number) => api.del(`/mgr/todos/${id}`));

/** Upload a menu photo; returns its stored url (/uploads/menu/…). */
export async function uploadMenuPhoto(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/v1/mgr/uploads/menu", { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data?.error ?? `Upload failed (${res.status})`, res.status);
  return data.url as string;
}
