"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

// backend: internal/handlers/adminws
export type SetupOutlet = { id: string; name: string; property: string; property_id: string; department: string };
export type SetupDept = { id: string; name: string; staff: number; hod: string };
export type SetupPrinter = {
  id: number; name: string; ip: string; port: number; paper: number; uses: string[]; drawer: boolean; copies: number; backup_id: number | null;
  outlet: string; outlet_id: string | null; device_id: string | null; device: string;
  health: "" | "ok" | "down"; health_msg: string; health_at: string | null; type: string;
};
export type SetupStation = { code: string; name: string; name_lo: string; outlet_id: string | null; id?: number };
export type SetupTill = { id: string; name: string; code: string; kind: string; outlet_id: string; last_seen: string | null; print_pending: number; print_failed: number; print_at: string | null };
export type PrinterInput = { name: string; ip: string; port: number; paper: number; uses: string[]; drawer: boolean; copies: number; backup_id: number | null; outlet_id: string | null; device_id: string | null };
export type SetupCategory = { id: number; name: string; outlets: string[] };
export type Setup = {
  outlets: SetupOutlet[]; departments: SetupDept[]; printers: SetupPrinter[]; categories: SetupCategory[];
  purchasing: { id: string; name: string; username: string }[]; stock: Record<string, string[]>;
  properties: { id: string; name: string }[]; hod_roles: string[]; stock_roles: string[];
  stations: SetupStation[]; tills: SetupTill[];
};

export const useSetup = () => useQuery({ queryKey: ["admin", "setup"], queryFn: () => api.get<Setup>("/admin-ws/setup") });

function useAdminMutation<TVars>(fn: (v: TVars) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }) });
}
export type CopyWhat = { menu: boolean; tables: boolean; settings: boolean };
export type AddOutletResult = { ok: boolean; id: string; copied: { items: number; stations: number; tables: number } };
/** copy_from: set the new outlet up like an existing one (its own menu + add-ons + recipes, stations, tables, category ticks, VAT / service) */
export const useAddOutlet = () =>
  useAdminMutation((b: { name: string; property_id: string; department: string; copy_from?: string; copy?: CopyWhat }) => api.post<AddOutletResult>("/admin-ws/outlets", b));
export const useAddDepartment = () => useAdminMutation((b: { name: string }) => api.post("/admin-ws/departments", b));
export const useSetHOD = () => useAdminMutation(({ id, role }: { id: string; role: string }) => api.put(`/admin-ws/departments/${id}/hod`, { role }));
export const useAddPrinter = () => useAdminMutation((b: PrinterInput) => api.post("/admin-ws/printers", b));
export const useUpdatePrinter = () => useAdminMutation(({ id, ...b }: PrinterInput & { id: number }) => api.put(`/admin-ws/printers/${id}`, b));
export const useAddStation = () => useAdminMutation((b: { name: string; outlet_id: string | null }) => api.post("/admin-ws/stations", b));
export const useRemoveStation = () => useAdminMutation((id: number) => api.del(`/admin-ws/stations/${id}`));
/** kitchen stations (built-in Hot / Cold / Bar + the ones added in Admin) — for menu editors */
export const useStations = (outlet?: string) =>
  useQuery({ queryKey: ["stations", outlet ?? ""], queryFn: () => api.get<SetupStation[]>(`/stations${outlet ? `?outlet=${outlet}` : ""}`), staleTime: 60_000 });
export const useRemovePrinter = () => useAdminMutation((id: number) => api.del(`/admin-ws/printers/${id}`));
export const useSetCategoryOutlets = () => useAdminMutation(({ id, outlets }: { id: number; outlets: string[] }) => api.put(`/admin-ws/categories/${id}/outlets`, { outlets }));
export const useSetStockAccess = () => useAdminMutation(({ role, outlets }: { role: string; outlets: string[] }) => api.put(`/admin-ws/stock-access/${role}`, { outlets }));

/** "Ready to sell?" checklist per outlet (server: till/readiness.go) */
export type ReadyItem = { key: string; level: "ok" | "warn" | "bad"; title: string; title_lo: string; detail: string; detail_lo: string; link?: string };
export type OutletReadiness = { outlet_id: string; outlet: string; property: string; department: string; ready: boolean; done: number; total: number; items: ReadyItem[] };
export const useReadiness = () => useQuery({ queryKey: ["admin", "readiness"], queryFn: () => api.get<OutletReadiness[]>("/pos/readiness") });
