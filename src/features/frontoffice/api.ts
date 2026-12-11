"use client";

import { createContext, useContext } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

// ── Types (backend: internal/handlers/till/pms.go + fo_web.go — the same hotel logic as the front-desk till) ──

export type RatePlan = { id: string; name: string; source: string; price: number; is_base: boolean };
export type RoomType = { id: string; name: string; base_rate: number; breakfast: number; max_adults: number; plans: RatePlan[] };
export type RoomStatus = "ready" | "dirty" | "check" | "ooo" | "closed";
export type Room = { id: string; room_no: string; room_type_id: string; status: RoomStatus; note: string; closed_until: string | null; cleaned_by: string };
export type ResStatus = "confirmed" | "checked_in" | "checked_out" | "cancelled";
export type Reservation = {
  id: string; res_no: string; guest: string; phone: string; adults: number; children: number; room_type_id: string; room_id: string | null;
  room_no: string; check_in: string; check_out: string; rate: number; rate_plan: string; source: string; status: ResStatus; notes: string;
  breakfast: boolean; breakfast_rate: number; vip: boolean; member_no: string; disc_pct: number; company_id: string | null; company: string;
  upgraded: boolean; by: string; checked_in_at: string | null; checked_out_at: string | null; total: number; paid: number; methods: string;
};
export type Source = { id: string; name: string; builtin: boolean; used: number };
export type Company = { id: string; name: string; contact: string; phone: string; address: string; terms_days: number; billed: number };
export type Member = { id: string; no: string; name: string; phone: string; email: string; notes: string; policy: string; disc_pct: number; joined: string };
export type ChecklistGroup = { header: string; items: string[] };
export type FoState = {
  today: string; me: string; is_fo: boolean; property: { id: string; name: string };
  types: RoomType[]; rooms: Room[]; reservations: Reservation[]; sources: Source[]; companies: Company[]; members: Member[];
  checklist: ChecklistGroup[]; doc: Record<string, string>;
};
export type FolioItem = { id: string; description: string; amount: number; source: string; by: string; at: string };
export type FolioPayment = { id: string; method: string; amount: number; company: string; reference: string; by: string; at: string };
export type Customer = { name: string; phone: string; bookings: number; nights: number; spent: number; last: string; vip: boolean; properties: string; members: string };
export type RevenueRow = { id: string; res_no: string; guest: string; room_no: string; method: string; amount: number; company: string; date: string; by: string };
export type CashDay = { date: string; amount: number; payments: number; stage: "with_desk" | "to_cashier_manager" | "with_cashier_manager" };
export type TrendBooking = { id: string; res_no: string; guest: string; room_no: string; check_in: string; check_out: string; source: string; status: ResStatus; total: number; booked_on: string; by: string };
export type ResInput = {
  id?: string; guest: string; phone: string; adults: number; children: number; room_id: string; check_in: string; check_out: string;
  rate_plan: string; source: string; member_no: string; company_id: string | null; vip: boolean; breakfast: boolean; notes: string; keep_rate?: boolean;
};

// ── The resort the desk works on (picked in the Front Office shell) ──

export const FoPropContext = createContext<{ prop: string; setProp: (id: string) => void }>({ prop: "", setProp: () => {} });
export const useFoProp = () => useContext(FoPropContext).prop;
const withProp = (path: string, prop: string) => (prop ? `${path}${path.includes("?") ? "&" : "?"}property=${prop}` : path);

export const useFoProperties = () =>
  useQuery({ queryKey: ["fo", "properties"], queryFn: () => api.get<{ properties: { id: string; name: string }[]; role: string }>("/fo/properties"), staleTime: 5 * 60_000 });

export function useFoState() {
  const prop = useFoProp();
  return useQuery({ queryKey: ["fo", prop, "state"], queryFn: () => api.get<FoState>(withProp("/fo/state", prop)), enabled: !!prop, refetchInterval: 60_000 });
}
export function useReservations(p: { q?: string; status?: string; date?: string }) {
  const prop = useFoProp();
  const s = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => v && s.set(k, v));
  return useQuery({ queryKey: ["fo", prop, "reservations", p], queryFn: () => api.get<Reservation[]>(withProp(`/fo/reservations?${s}`, prop)), enabled: !!prop });
}
export function useFolio(id: string | null) {
  const prop = useFoProp();
  return useQuery({
    queryKey: ["fo", prop, "folio", id],
    queryFn: () => api.get<{ items: FolioItem[]; payments: FolioPayment[] }>(withProp(`/fo/folio/${id}`, prop)),
    enabled: !!prop && !!id,
  });
}
export function useCustomers() {
  const prop = useFoProp();
  return useQuery({ queryKey: ["fo", prop, "customers"], queryFn: () => api.get<Customer[]>(withProp("/fo/customers", prop)), enabled: !!prop });
}
export function useFoRevenue() {
  const prop = useFoProp();
  return useQuery({ queryKey: ["fo", prop, "revenue"], queryFn: () => api.get<RevenueRow[]>(withProp("/fo/revenue", prop)), enabled: !!prop });
}
export function useFoCash() {
  const prop = useFoProp();
  return useQuery({ queryKey: ["fo", prop, "cash"], queryFn: () => api.get<CashDay[]>(withProp("/fo/cash", prop)), enabled: !!prop });
}
export function useTrend(from: string, to: string) {
  const prop = useFoProp();
  return useQuery({
    queryKey: ["fo", prop, "trend", from, to],
    queryFn: () => api.get<{ from: string; to: string; bookings: TrendBooking[] }>(withProp(`/fo/trend?from=${from}&to=${to}`, prop)),
    enabled: !!prop,
  });
}

// ── Writes: every one refreshes the desk ──

function useFoMutation<TVars, TRes = unknown>(fn: (prop: string, v: TVars) => Promise<TRes>) {
  const qc = useQueryClient();
  const prop = useFoProp();
  return useMutation({
    mutationFn: (v: TVars) => fn(prop, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fo"] });
      qc.invalidateQueries({ queryKey: ["mgr"] });
      qc.invalidateQueries({ queryKey: ["fin"] });
    },
  });
}

export const useSaveReservation = () => useFoMutation((p, b: ResInput) => api.post<{ ok: boolean; id: string }>(withProp("/fo/reservations", p), b));
export const useResAction = () =>
  useFoMutation((p, { id, action }: { id: string; action: "cancel" | "checkin" | "checkout" }) => api.post(withProp(`/fo/reservations/${id}/do/${action}`, p)));
export const useAddCharge = () =>
  useFoMutation((p, { id, ...b }: { id: string; description: string; amount: number }) => api.post(withProp(`/fo/reservations/${id}/charges`, p), b));
export const useRemoveCharge = () => useFoMutation((p, id: string) => api.del(withProp(`/fo/charges/${id}`, p)));
export const usePay = () =>
  useFoMutation((p, { id, ...b }: { id: string; method: string; company_id?: string | null; reference: string }) =>
    api.post<{ ok: boolean; amount: number }>(withProp(`/fo/reservations/${id}/pay`, p), b),
  );
export const useRoomStatus = () =>
  useFoMutation((p, { id, ...b }: { id: string; to: RoomStatus; note?: string; days?: number }) => api.post(withProp(`/fo/rooms/${id}/status`, p), b));
export const useSaveRoom = () => useFoMutation((p, b: { id?: string; room_no: string; room_type_id: string }) => api.post(withProp("/fo/rooms", p), b));
export const useRemoveRoom = () => useFoMutation((p, id: string) => api.del(withProp(`/fo/rooms/${id}`, p)));
export const useSaveType = () => useFoMutation((p, b: { id?: string; name: string; base_rate: number; breakfast: number }) => api.post(withProp("/fo/types", p), b));
export const useAddPlan = () =>
  useFoMutation((p, { type_id, ...b }: { type_id: string; name: string; source: string; price: number }) => api.post(withProp(`/fo/types/${type_id}/plans`, p), b));
export const useSetPlan = () => useFoMutation((p, { id, price }: { id: string; price: number }) => api.put(withProp(`/fo/plans/${id}`, p), { price }));
export const useRemovePlan = () => useFoMutation((p, id: string) => api.del(withProp(`/fo/plans/${id}`, p)));
export const useSaveSource = () => useFoMutation((p, name: string) => api.post(withProp("/fo/sources", p), { name }));
export const useRemoveSource = () => useFoMutation((p, id: string) => api.del(withProp(`/fo/sources/${id}`, p)));
export const useSaveCompany = () =>
  useFoMutation((p, b: { id?: string; name: string; contact: string; phone: string; address: string; terms_days: number }) => api.post(withProp("/fo/companies", p), b));
export const useSaveMember = () =>
  useFoMutation((p, b: { id?: string; no?: string; name?: string; phone?: string; email?: string; notes?: string; policy: string; disc_pct: number }) =>
    api.post(withProp("/fo/members", p), b),
  );
export const useSaveSettings = () =>
  useFoMutation((p, b: { checklist?: ChecklistGroup[]; doc?: Record<string, string> }) => api.put(withProp("/fo/settings", p), b));
export const useSendRevenue = () => useFoMutation((p) => api.post<{ sent: number; amount: number }>(withProp("/fo/revenue/send", p)));

// ── Shared helpers ──

export const nightsOf = (a: string, b: string) => Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000));
export const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** live bookings that hold a room on a night (check_in ≤ night < check_out) */
export const holds = (r: Reservation, night: string) => (r.status === "confirmed" || r.status === "checked_in") && r.check_in <= night && night < r.check_out;
