"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { AuditRow } from "@/features/finance/api";

// ── Types (backend: internal/handlers/executive) ──

export type Waiting = { plans: number; hr: number; other: number; periods: number; bill_reqs: number; reminded?: number };
export type ExecAlert = { icon: string; tone: "warn" | "low" | "info"; text: string; href: string };
export type GMDash = {
  date: string; property_id: string | null; property: string;
  revenue: number; covers: number; bills: number; revenue_last_week: number; covers_last_week: number; bills_last_week: number;
  food_cost_pct: number; hours: { hour: number; covers: number; bills: number; total: number }[]; payments: { method: string; amount: number }[];
  waiting: Waiting; alerts: ExecAlert[];
};
export type PropCompare = { id: string; name: string; revenue: number; covers: number; occupancy: number; in_house: number; staff: number; assets: number; food_cost_pct: number };
export type Overview = {
  date: string; revenue: number; revenue_last_week: number; covers: number; bills: number; occupancy: number; booked: number; in_house: number;
  net_mtd: number; rev_mtd: number; turnover_pct: number; staff: number; resigned_12m: number; food_cost_pct: number;
  trend: { date: string; total: number; by: Record<string, number> }[]; properties: PropCompare[]; alerts: ExecAlert[]; waiting: Waiting;
};
export type FinRow = { label: string; rev: number; cogs: number; oh: number; ebitda: number; ebit: number; net: number };
export type PmsRow = { label: string; group?: string; avail: number; occ: number; occ_pct: number; adr: number; revpar: number; rev: number };
export type PmsPerf = { mode: string; from: string; to: string; year: string; rooms: number; rows: PmsRow[]; total: PmsRow; channels: { name: string; cat: "Direct" | "TA" | "OTA"; occ: number; rev: number; adr: number }[] };
export type Coupon = { id: string; code: string; pct: number; start: string; expiry: string; qty: number; used: number; comment: string; active: boolean; property_id: string | null; property: string; status: "active" | "scheduled" | "expired" | "off"; editable: boolean };
export type CouponInput = { code?: string; pct: number; start: string; expiry: string; qty: number; comment: string; property_id?: string | null; active?: boolean };

const q = (p: Record<string, string | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v) s.set(k, v);
  const t = s.toString();
  return t ? `?${t}` : "";
};

export const useWaiting = () => useQuery({ queryKey: ["exec", "waiting"], queryFn: () => api.get<Waiting>("/exec/waiting"), refetchInterval: 60_000 });
export const useGMDash = (property: string) =>
  useQuery({ queryKey: ["exec", "gm", property], queryFn: () => api.get<GMDash>(`/exec/gm-dashboard${q({ property: property === "all" ? undefined : property, all: property === "all" ? "1" : undefined })}`), refetchInterval: 60_000 });
export const useOverview = (date: string, property: string) =>
  useQuery({ queryKey: ["exec", "overview", date, property], queryFn: () => api.get<Overview>(`/exec/overview${q({ date, property })}`) });
export const useFinDetail = (mode: string, month: string, year: string, property: string) =>
  useQuery({ queryKey: ["exec", "fin", mode, month, year, property], queryFn: () => api.get<{ mode: string; rows: FinRow[] }>(`/exec/fin-detail${q({ mode, month, year, property })}`) });
export const usePmsPerf = (p: { mode: string; from?: string; to?: string; year?: string; property?: string; seg?: string }, base = "/exec/pms") =>
  useQuery({ queryKey: ["exec", "pms", base, p], queryFn: () => api.get<PmsPerf>(`${base}${q({ ...p, all: p.property ? undefined : "1" })}`) });
export const useCoupons = () => useQuery({ queryKey: ["exec", "coupons"], queryFn: () => api.get<Coupon[]>("/exec/coupons") });
export const useAuditAll = (module: string) => useQuery({ queryKey: ["exec", "audit", module], queryFn: () => api.get<AuditRow[]>(`/fin/audit?module=${encodeURIComponent(module)}`) });

function useExecMutation<TVars, TRes = unknown>(fn: (v: TVars) => Promise<TRes>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["exec"] });
      qc.invalidateQueries({ queryKey: ["fin"] });
    },
  });
}
export const useCreateCoupon = () => useExecMutation((b: CouponInput) => api.post("/exec/coupons", b));
export const useUpdateCoupon = () => useExecMutation(({ id, ...b }: CouponInput & { id: string }) => api.put(`/exec/coupons/${id}`, b));
export const useCapitalizeProject = () =>
  useExecMutation(({ id, ...b }: { id: string; category: string; life_years: number }) => api.post<{ asset_code: string; amount: number }>(`/fin/projects/${id}/capitalize`, b));
