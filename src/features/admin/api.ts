"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

// backend: internal/handlers/adminws
export type SetupOutlet = { id: string; name: string; property: string; property_id: string; department: string };
export type SetupDept = { id: string; name: string; staff: number; hod: string };
export type SetupPrinter = { id: number; name: string; ip: string; type: string; outlet: string; outlet_id: string | null };
export type SetupCategory = { id: number; name: string; outlets: string[] };
export type Setup = {
  outlets: SetupOutlet[]; departments: SetupDept[]; printers: SetupPrinter[]; categories: SetupCategory[];
  purchasing: { id: string; name: string; username: string }[]; stock: Record<string, string[]>;
  properties: { id: string; name: string }[]; hod_roles: string[]; stock_roles: string[];
};

export const useSetup = () => useQuery({ queryKey: ["admin", "setup"], queryFn: () => api.get<Setup>("/admin-ws/setup") });

function useAdminMutation<TVars>(fn: (v: TVars) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }) });
}
export const useAddOutlet = () => useAdminMutation((b: { name: string; property_id: string; department: string }) => api.post("/admin-ws/outlets", b));
export const useAddDepartment = () => useAdminMutation((b: { name: string }) => api.post("/admin-ws/departments", b));
export const useSetHOD = () => useAdminMutation(({ id, role }: { id: string; role: string }) => api.put(`/admin-ws/departments/${id}/hod`, { role }));
export const useAddPrinter = () => useAdminMutation((b: { name: string; ip: string; type: string; outlet_id: string | null }) => api.post("/admin-ws/printers", b));
export const useRemovePrinter = () => useAdminMutation((id: number) => api.del(`/admin-ws/printers/${id}`));
export const useSetCategoryOutlets = () => useAdminMutation(({ id, outlets }: { id: number; outlets: string[] }) => api.put(`/admin-ws/categories/${id}/outlets`, { outlets }));
export const useSetStockAccess = () => useAdminMutation(({ role, outlets }: { role: string; outlets: string[] }) => api.put(`/admin-ws/stock-access/${role}`, { outlets }));
