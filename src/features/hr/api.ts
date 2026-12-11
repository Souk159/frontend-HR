"use client";

import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { ApiError, api } from "@/lib/api";
import type {
  Accepted,
  Account,
  Approval,
  ApprovalRule,
  Attendance,
  BenefitKey,
  Benefits,
  BonusType,
  Coordinator,
  CostLines,
  Created,
  CrossHelp,
  DailyHire,
  DailyHireDay,
  Department,
  DeptRules,
  FinalPayRow,
  HolidayEligibility,
  HRAccess,
  LeaveBalance,
  LeaveRequest,
  LeaveType,
  ManualHours,
  MealLogEntry,
  MealUse,
  OrgBranch,
  OrgSettings,
  OTDay,
  OTKind,
  Outlet,
  Overview,
  PayrollPreview,
  Property,
  PropertyAdmin,
  PublicHoliday,
  ScAllocation,
  Scanner,
  ScSplit,
  ServiceChargeMonth,
  Staff,
  StaffInput,
} from "./types";

/** Query keys — one place so mutations can invalidate precisely. */
export const hrKeys = {
  me: ["hr", "me"] as const,
  departments: ["hr", "departments"] as const,
  staff: (includeResigned = false) => ["hr", "staff", includeResigned] as const,
  properties: ["hr", "properties"] as const,
  outlets: ["hr", "outlets"] as const,
  attendance: (date: string) => ["hr", "attendance", date] as const,
  leaveTypes: ["hr", "leave-types"] as const,
  leaveRequests: ["hr", "leave-requests"] as const,
  leaveQuota: ["hr", "leave-quota"] as const,
  dailyHires: (date: string, propertyId: string) => ["hr", "daily-hires", date, propertyId] as const,
  dailyHireDays: ["hr", "daily-hire-days"] as const,
  approvals: (status: "pending" | "all") => ["hr", "approvals", status] as const,
  approval: (id: string) => ["hr", "approval", id] as const,
  serviceCharge: (month: string) => ["hr", "service-charge", month] as const,
  payroll: (month: string) => ["hr", "payroll", month] as const,
  org: ["hr", "org"] as const,
  overview: ["hr", "overview"] as const,
  coordinators: ["hr", "coordinators"] as const,
  scanners: ["hr", "scanners"] as const,
  orgSettings: ["hr", "org-settings"] as const,
  approvalRules: ["hr", "approval-rules"] as const,
  resigned: ["hr", "resigned"] as const,
  manualHours: (month: string) => ["hr", "manual-hours", month] as const,
  ot: (date: string) => ["hr", "ot", date] as const,
  bonusTypes: (month: string) => ["hr", "bonus-types", month] as const,
  costLines: ["hr", "cost-lines"] as const,
  holidays: ["hr", "public-holidays"] as const,
  benefits: ["hr", "benefits"] as const,
  crossHelp: (year: string) => ["hr", "cross-help", year] as const,
  accounts: ["hr", "accounts"] as const,
  propertiesAll: ["hr", "properties", "all"] as const,
  scannerSettings: ["hr", "scanner-settings"] as const,
};

// ── Queries ──────────────────────────────────────────────────────────────────
export const useHRAccess = () => useQuery({ queryKey: hrKeys.me, queryFn: () => api.get<HRAccess>("/hr/me") });
/** The resort the signed-in account is limited to; null = central HR (every resort). */
export const useMyResort = () => useHRAccess().data?.property ?? null;
export const useDepartments = () =>
  useQuery({ queryKey: hrKeys.departments, queryFn: () => api.get<Department[]>("/hr/departments") });
export const useStaff = (includeResigned = false) =>
  useQuery({
    queryKey: hrKeys.staff(includeResigned),
    queryFn: () => api.get<Staff[]>(`/hr/staff${includeResigned ? "?include_resigned=1" : ""}`),
  });
/** the resorts the user works with; all = every resort (a resort account otherwise gets only its own) */
export const useProperties = (all = false) =>
  useQuery({
    queryKey: all ? [...hrKeys.properties, "all"] : hrKeys.properties,
    queryFn: () => api.get<Property[]>(all ? "/hr/properties?all=1" : "/hr/properties"),
    staleTime: 300_000,
  });
export const useOutlets = () =>
  useQuery({ queryKey: hrKeys.outlets, queryFn: () => api.get<Outlet[]>("/hr/outlets"), staleTime: 300_000 });
export const useAttendance = (date: string) =>
  useQuery({ queryKey: hrKeys.attendance(date), queryFn: () => api.get<Attendance[]>(`/hr/attendance?date=${date}`) });
export const useLeaveTypes = () =>
  useQuery({ queryKey: hrKeys.leaveTypes, queryFn: () => api.get<LeaveType[]>("/hr/leave-types") });
export const useLeaveRequests = () =>
  useQuery({ queryKey: hrKeys.leaveRequests, queryFn: () => api.get<LeaveRequest[]>("/hr/leave-requests") });
export const useLeaveQuota = () =>
  useQuery({
    queryKey: hrKeys.leaveQuota,
    queryFn: () => api.get<{ leave_types: LeaveType[]; balances: LeaveBalance[] }>("/hr/leave-quota"),
  });
/** One resort's part-time list for a date (a resort account always gets its own). */
export const useDailyHires = (date: string, propertyId: string) =>
  useQuery({
    queryKey: hrKeys.dailyHires(date, propertyId),
    enabled: !!propertyId,
    queryFn: () =>
      api.get<{ hires: DailyHire[]; status: DailyHireDay["status"]; sent_to_accounting: string | null }>(
        `/hr/daily-hires?date=${date}&property_id=${propertyId}`,
      ),
  });
export const useDailyHireDays = () =>
  useQuery({ queryKey: hrKeys.dailyHireDays, queryFn: () => api.get<DailyHireDay[]>("/hr/daily-hire-days") });
export const useApprovals = (status: "pending" | "all", enabled = true) =>
  useQuery({
    queryKey: hrKeys.approvals(status),
    queryFn: () => api.get<Approval[]>(`/hr/approvals?status=${status}`),
    enabled,
    refetchInterval: status === "pending" ? 60_000 : false,
  });
export const useApprovalDetail = (id: string | null) =>
  useQuery({
    queryKey: hrKeys.approval(id ?? ""),
    queryFn: () => api.get<{ approval: Approval; hires?: DailyHire[] }>(`/hr/approvals/${id}`),
    enabled: !!id,
  });
export const useServiceCharge = (month: string) =>
  useQuery({
    queryKey: hrKeys.serviceCharge(month),
    queryFn: () => api.get<ServiceChargeMonth>(`/hr/service-charge?month=${month}`),
  });
export const usePayroll = (month: string) =>
  useQuery({ queryKey: hrKeys.payroll(month), queryFn: () => api.get<PayrollPreview>(`/hr/payroll-live?month=${month}`) });
export const useOrg = () => useQuery({ queryKey: hrKeys.org, queryFn: () => api.get<OrgBranch[]>("/hr/org") });
export const useOverview = () => useQuery({ queryKey: hrKeys.overview, queryFn: () => api.get<Overview>("/hr/overview") });
export const useCoordinators = () =>
  useQuery({
    queryKey: hrKeys.coordinators,
    queryFn: () => api.get<{ coordinators: Coordinator[]; available_tabs: string[]; available_flags?: string[] }>("/hr/coordinators"),
  });
export const useScanners = () => useQuery({ queryKey: hrKeys.scanners, queryFn: () => api.get<Scanner[]>("/hr/scanners") });
export const useOrgSettings = () =>
  useQuery({ queryKey: hrKeys.orgSettings, queryFn: () => api.get<OrgSettings>("/hr/org-settings") });
export const useApprovalRules = () =>
  useQuery({
    queryKey: hrKeys.approvalRules,
    queryFn: () => api.get<{ rules: ApprovalRule[]; pending_change: string | null }>("/hr/approval-rules"),
  });
export const useResigned = () => useQuery({ queryKey: hrKeys.resigned, queryFn: () => api.get<FinalPayRow[]>("/hr/resigned") });
export const useOT = (date: string) => useQuery({ queryKey: hrKeys.ot(date), queryFn: () => api.get<OTDay>(`/hr/ot?date=${date}`) });
export const useManualHours = (month: string) =>
  useQuery({ queryKey: hrKeys.manualHours(month), queryFn: () => api.get<ManualHours>(`/hr/manual-hours?month=${month}`) });
export const useBonusTypes = (month: string, enabled = true) =>
  useQuery({
    queryKey: hrKeys.bonusTypes(month),
    queryFn: () => api.get<BonusType[]>(`/hr/bonus-types?month=${month}`),
    enabled,
  });
export const useCostLines = () => useQuery({ queryKey: hrKeys.costLines, queryFn: () => api.get<CostLines>("/hr/cost-lines") });
export const useAccounts = (enabled = true) =>
  useQuery({
    queryKey: hrKeys.accounts,
    queryFn: () => api.get<{ accounts: Account[]; assignable_roles: string[] }>("/hr/accounts"),
    enabled,
  });
export const useAllProperties = (enabled = true) =>
  useQuery({ queryKey: hrKeys.propertiesAll, queryFn: () => api.get<PropertyAdmin[]>("/hr/properties/all"), enabled });
export const useScannerSettings = () =>
  useQuery({ queryKey: hrKeys.scannerSettings, queryFn: () => api.get<{ adms_server: string }>("/hr/scanner-settings") });
export const useBenefits = () => useQuery({ queryKey: hrKeys.benefits, queryFn: () => api.get<Benefits>("/hr/benefits") });
/** granted null = back to the length-of-service rule */
export const useRequestBenefitOverride = () =>
  useHRMutation(
    (body: { user_id: string; benefit: BenefitKey; granted: boolean | null }) => api.post<Accepted>("/hr/benefits/override", body),
    [HR_ALL],
  );
export const useRequestBenefitRules = () =>
  useHRMutation((body: Record<BenefitKey, number>) => api.put<Accepted>("/hr/benefits/rules", body), [HR_ALL]);
export const useCrossHelp = (year: string) =>
  useQuery({ queryKey: hrKeys.crossHelp(year), queryFn: () => api.get<CrossHelp[]>(`/hr/cross-help?year=${year}`) });
export const useCreateCrossHelp = () =>
  useHRMutation(
    (body: { user_id: string; date: string; help_department_id: string; minutes: number; note: string }) =>
      api.post<{ id: string; bonus: number; rate: number }>("/hr/cross-help", body),
    [["hr", "cross-help"], ["hr", "payroll"]],
  );
export const useDeleteCrossHelp = () =>
  useHRMutation((id: string) => api.del(`/hr/cross-help/${id}`), [["hr", "cross-help"], ["hr", "payroll"]]);
export const useScSplit = (month: string, propertyId: string) =>
  useQuery({
    queryKey: ["hr", "service-charge", "split", month, propertyId],
    enabled: !!propertyId,
    queryFn: () => api.get<ScSplit>(`/hr/service-charge/split?month=${month}&property_id=${propertyId}`),
  });
const SC: QueryKey[] = [["hr", "service-charge"], ["hr", "payroll"]];
/** total null = back to the POS total */
export const useSetManualServiceCharge = () =>
  useHRMutation((body: { month: string; property_id: string; total: number | null }) => api.put("/hr/service-charge/manual", body), SC);
export const useRecordScSplit = () =>
  useHRMutation((body: { month: string; property_id: string }) => api.post<{ id: string; employees: number }>("/hr/service-charge/record", body), SC);
export const useRequestScEligibility = () =>
  useHRMutation(
    (body: { user_id: string; gets: boolean; full: boolean }[]) =>
      api.post<{ requests_created: number; applied: number }>("/hr/service-charge/eligibility", body),
    [HR_ALL],
  );
export const useMeals = () =>
  useQuery({ queryKey: ["hr", "meals"], queryFn: () => api.get<{ date: string; unused_daily: "expire" | "carry"; rows: MealUse[] }>("/hr/meals") });
export const useMealLog = (month: string) =>
  useQuery({ queryKey: ["hr", "meals", "log", month], queryFn: () => api.get<MealLogEntry[]>(`/hr/meals/log?month=${month}`) });
const MEALS: QueryKey[] = [["hr", "meals"], ["hr", "staff"]];
export const useRecordMeal = () =>
  useHRMutation((body: { user_id: string; date: string; meals: number; note: string }) => api.post("/hr/meals", body), MEALS);
export const useDeleteMeal = () => useHRMutation((id: string) => api.del(`/hr/meals/${id}`), MEALS);
export const useSavePayrollFx = () =>
  useHRMutation((body: { month: string; usd: number; thb: number }) => api.put("/hr/payroll-live/fx", body), [["hr", "payroll"], ["hr", "service-charge"]]);
export const useRequestTransfer = () =>
  useHRMutation(
    ({ id, ...body }: { id: string; department_id: string; property_id: string }) => api.post<Accepted>(`/hr/staff/${id}/transfer`, body),
    [HR_ALL],
  );
export const usePublicHolidays = () =>
  useQuery({ queryKey: hrKeys.holidays, queryFn: () => api.get<PublicHoliday[]>("/hr/public-holidays") });

// ── Mutations ────────────────────────────────────────────────────────────────

/** Mutation that refreshes the given query groups (prefix match) on success. */
function useHRMutation<TVars, TRes = unknown>(fn: (v: TVars) => Promise<TRes>, invalidate: QueryKey[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      for (const key of invalidate) qc.invalidateQueries({ queryKey: key });
    },
  });
}

// A request may be applied at once when its Approval Rule needs no approval, so
// change requests refresh everything they could have touched.
const HR_ALL: QueryKey = ["hr"];

export const useRequestNewDepartment = () =>
  useHRMutation((body: DeptRules) => api.post<Accepted>("/hr/departments", body), [HR_ALL]);
export const useRequestDepartmentChanges = () =>
  useHRMutation(
    (body: { department_id: string; quota?: number; base_salary?: number }[]) =>
      api.post<Created>("/hr/departments/changes", body),
    [HR_ALL],
  );
export const useRequestWorkRules = () =>
  useHRMutation(
    ({ id, rules }: { id: string; rules: DeptRules }) => api.post<Accepted>(`/hr/departments/${id}/work-rules`, rules),
    [HR_ALL],
  );

export const fetchNextEmployeeNo = () => api.get<{ employee_no: string }>("/hr/staff/next-id");
export const useCreateStaff = () =>
  useHRMutation((body: StaffInput) => api.post<Staff>("/hr/staff", body), [["hr", "staff"], hrKeys.departments, ["hr", "attendance"]]);
export const useRequestStaffChange = () =>
  useHRMutation(({ id, body }: { id: string; body: StaffInput }) => api.put<Accepted>(`/hr/staff/${id}`, body), [HR_ALL]);
export const useRequestResignation = () =>
  useHRMutation(
    ({ id, final_hours }: { id: string; final_hours: number | null }) => api.post<Accepted>(`/hr/staff/${id}/resign`, { final_hours }),
    [HR_ALL],
  );
export const useRequestMealQuotas = () =>
  useHRMutation(
    (body: { user_id: string; meal_quota: number; meal_quota_per_day?: number }[]) => api.post<Created>("/hr/staff/meal-quotas", body),
    [HR_ALL],
  );
/** Profile photo — applies immediately (no approval). */
async function sendPhoto(id: string, file: File) {
  const body = new FormData();
  body.append("photo", file);
  const res = await fetch(`/api/v1/hr/staff/${id}/photo`, { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? "Upload failed", res.status);
  return data as { photo_url: string };
}
export const useUploadStaffPhoto = () =>
  useHRMutation(({ id, file }: { id: string; file: File }) => sendPhoto(id, file), [["hr", "staff"], ["hr", "attendance"]]);
export const useDeleteStaffPhoto = () =>
  useHRMutation((id: string) => api.del(`/hr/staff/${id}/photo`), [["hr", "staff"], ["hr", "attendance"]]);

export const useUpdateBenefits = () =>
  useHRMutation(
    ({ id, ...body }: { id: string; benefit_notes?: string; gets_service_charge?: boolean }) =>
      api.patch(`/hr/staff/${id}/benefits`, body),
    [["hr", "staff"], ["hr", "service-charge"], ["hr", "payroll"]],
  );

export const useCreateLeaveType = () =>
  useHRMutation((body: { name: string; default_quota: number }) => api.post<LeaveType>("/hr/leave-types", body), [
    hrKeys.leaveTypes,
    hrKeys.leaveQuota,
  ]);
export const useCreateLeaveRequest = () =>
  useHRMutation(
    (body: { user_id: string; leave_type_id: number; start_date: string; end_date: string; days: number; reason: string }) =>
      api.post<Accepted>("/hr/leave-requests", body),
    [HR_ALL],
  );
export const useSetCustomLeaveQuota = () =>
  useHRMutation((body: { user_id: string; leave_type_id: number; quota: number }) => api.put("/hr/leave-quota", body), [
    hrKeys.leaveQuota,
  ]);

const PART_TIME: QueryKey[] = [["hr", "daily-hires"], hrKeys.dailyHireDays, ["hr", "payroll"]];
export const useCreateDailyHire = () =>
  useHRMutation(
    (body: {
      work_date: string;
      property_id: string;
      name: string;
      department_id: string;
      outlet_id: string | null;
      price_per_day: number;
      comment: string;
    }) =>
      api.post("/hr/daily-hires", body),
    PART_TIME,
  );
export const useUpdateDailyHire = () =>
  useHRMutation(({ id, ...body }: { id: string; name?: string; price_per_day?: number }) => api.patch(`/hr/daily-hires/${id}`, body), PART_TIME);
export const useDeleteDailyHire = () => useHRMutation((id: string) => api.del(`/hr/daily-hires/${id}`), PART_TIME);
export const useDailyHireDayAction = () =>
  useHRMutation(
    ({ date, propertyId, action }: { date: string; propertyId: string; action: "submit" | "unlock" | "send-to-accounting" }) =>
      api.post<{ approval_id?: string; applied?: boolean; messages_sent?: number }>(
        `/hr/daily-hire-days/${date}/${action}?property_id=${propertyId}`,
      ),
    [HR_ALL],
  );

export const useCancelApproval = () => useHRMutation((id: string) => api.post(`/hr/approvals/${id}/cancel`), [["hr"]]);
/** v249 "Remind": nudge the signers of a waiting request (once an hour). */
export const useRemindApproval = () =>
  useHRMutation((id: string) => api.post<{ reminded: string[] }>(`/hr/approvals/${id}/remind`), [["hr"]]);
/** v249 "Extend": probation / contract end + N months, through profile-change approval. */
export const useExtendStaff = () =>
  useHRMutation(
    ({ id, what, months = 3 }: { id: string; what: "probation" | "contract"; months?: number }) =>
      api.post<Accepted>(`/hr/staff/${id}/extend`, { what, months }),
    [HR_ALL],
  );
/** v249 "Choose people" for a bonus type — goes to GM / COO. */
export const useBonusPeople = () =>
  useHRMutation(
    ({ id, user_ids }: { id: string; user_ids: string[] }) => api.put<Accepted>(`/hr/bonus-types/${id}/people`, { user_ids }),
    [HR_ALL],
  );
export const useDecideApproval = () =>
  useHRMutation(
    ({ id, decision }: { id: string; decision: "approved" | "denied" }) =>
      api.post<{ status: "approved" | "denied" | "pending" }>(`/hr/approvals/${id}/decide`, { decision }),
    [["hr"]], // an approval can change almost anything in HR
  );

export const useSaveScAllocation = () =>
  useHRMutation((body: ScAllocation[]) => api.put("/hr/service-charge/allocation", body), [["hr", "service-charge"], ["hr", "payroll"]]);
export const useSendPayroll = () =>
  useHRMutation((month: string) => api.post<{ messages_sent: number }>("/hr/payroll-live/send-to-accounting", { month }), [
    ["hr", "payroll"],
  ]);
export const usePayrollMonthAction = () =>
  useHRMutation(({ month, action }: { month: string; action: "submit" | "close" }) => api.post<Accepted>(`/hr/payroll-live/${action}`, { month }), [
    HR_ALL,
  ]);

export const useSaveOrgSettings = () => useHRMutation((body: OrgSettings) => api.put<OrgSettings>("/hr/org-settings", body), [HR_ALL]);
export const useRequestApprovalRules = () =>
  useHRMutation((rules: { type: string; roles: string[]; mode: string }[]) => api.put<Accepted>("/hr/approval-rules", rules), [HR_ALL]);
export const useRequestCostLabels = () =>
  useHRMutation((body: { department_id: string; label: string; group: string }[]) => api.put<Accepted>("/hr/cost-labels", body), [
    HR_ALL,
  ]);
export const useManualClock = () =>
  useHRMutation(
    (body: { user_id: string; date: string; clock_in: string; clock_out: string; reason: string }) =>
      api.post<Accepted>("/hr/manual-hours/day", body),
    [HR_ALL],
  );
/** Corrections to a date's OT list — back to draft until the date is finalized again. */
export const useSaveOTDay = () =>
  useHRMutation(
    (body: { date: string; lines: { user_id: string; final_hours: number; kind: OTKind; removed: boolean }[] }) =>
      api.put<{ changed: number }>("/hr/ot/day", body),
    [["hr", "ot"], ["hr", "payroll"]],
  );
export const useFinalizeOTDay = () =>
  useHRMutation(
    (body: { date: string; doc_ref: string }) => api.post<{ people: number; hours: number }>("/hr/ot/day/finalize", body),
    [["hr", "ot"], ["hr", "payroll"], ["hr", "manual-hours"]],
  );
export const useManualTotal = () =>
  useHRMutation(
    (body: { user_id: string; month: string; hours_worked: number; ot_hours: number; ot_hours_daily: number; reason: string }) =>
      api.post<Accepted>("/hr/manual-hours/total", body),
    [HR_ALL],
  );
export type BonusTypeInput = Pick<
  BonusType,
  "name" | "kind" | "amount" | "pct" | "revenue_outlet_id" | "target_scope" | "cost_group" | "cost_line" | "target_pct" | "target_amount" | "share_pct"
>;
export const useCreateBonusType = () =>
  useHRMutation((body: BonusTypeInput) => api.post<{ id: string }>("/hr/bonus-types", body), [HR_ALL]);
export const useDeleteBonusType = () => useHRMutation((id: string) => api.del(`/hr/bonus-types/${id}`), [HR_ALL]);
export const useCreateHoliday = () =>
  useHRMutation(
    (body: { name: string; days: number; valid_from: string; valid_to: string } & HolidayEligibility) => api.post("/hr/public-holidays", body),
    [HR_ALL],
  );
export const useHolidayPayout = () =>
  useHRMutation(({ id, month }: { id: string; month: string }) => api.post<Accepted>(`/hr/public-holidays/${id}/payout`, { month }), [
    HR_ALL,
  ]);

export const useCreateBranch = () => useHRMutation((name: string) => api.post("/hr/org/branches", { name }), [hrKeys.org]);
export const useCreatePosition = () =>
  useHRMutation(
    (body: { branch_id: string; title: string; reports_to_id: string | null; user_id: string | null }) =>
      api.post("/hr/org/positions", body),
    [hrKeys.org],
  );
export const useAssignPosition = () =>
  useHRMutation(({ id, user_id }: { id: string; user_id: string | null }) => api.patch(`/hr/org/positions/${id}`, { user_id }), [
    hrKeys.org,
  ]);
export const useDeletePosition = () => useHRMutation((id: string) => api.del(`/hr/org/positions/${id}`), [hrKeys.org]);

export const useSetCoordinatorTabs = () =>
  useHRMutation(({ id, tabs }: { id: string; tabs: string[] }) => api.put(`/hr/coordinators/${id}/tabs`, { tabs }), [
    hrKeys.coordinators,
  ]);
export const useUpdateScanner = () =>
  useHRMutation(({ id, ...body }: { id: string; property_id: string | null; label?: string }) => api.patch(`/hr/scanners/${id}`, body), [
    hrKeys.scanners,
    ["hr", "attendance"],
  ]);
/** Registers a scanner by serial number (admin / GM / owner), then assigns its property. */
export const useRegisterScanner = () =>
  useHRMutation(
    async ({ serial_no, label, property_id }: { serial_no: string; label: string; property_id: string | null }) => {
      const { id } = await api.post<{ id: string }>("/hr/devices", { serial_no, label });
      if (property_id) await api.patch(`/hr/scanners/${id}`, { property_id, label });
      return id;
    },
    [hrKeys.scanners],
  );
const PROPERTY_USERS: QueryKey[] = [hrKeys.properties, hrKeys.scanners, ["hr", "staff"], ["hr", "attendance"]];
export const useCreateProperty = () =>
  useHRMutation((name: string) => api.post<Property>("/hr/properties", { name }), PROPERTY_USERS);
export const useRenameProperty = () =>
  useHRMutation(({ id, name }: { id: string; name: string }) => api.patch<Property>(`/hr/properties/${id}`, { name }), PROPERTY_USERS);

// ── Edit / remove (settings that could only be created before) ──────────────
export const useCreateAccount = () =>
  useHRMutation(
    (body: {
      username: string;
      full_name: string;
      role: string;
      password: string;
      employee_user_id: string | null;
      /** "" = central */
      property_id: string;
    }) =>
      api.post<{ id: string }>("/hr/accounts", body),
    [hrKeys.accounts, ["hr", "staff"]],
  );
export const useUpdateAccount = () =>
  useHRMutation(
    ({ id, ...body }: { id: string; full_name?: string; role?: string; is_active?: boolean; property_id?: string }) =>
      api.patch(`/hr/accounts/${id}`, body),
    [hrKeys.accounts],
  );
export const useResetAccountPassword = () =>
  useHRMutation(({ id, password }: { id: string; password: string }) => api.post(`/hr/accounts/${id}/password`, { password }), []);
export const useChangeOwnPassword = () =>
  useHRMutation(
    (body: { current_password: string; new_password: string }) => api.post("/auth/change-password", body),
    [],
  );
export const useRequestDepartmentEdit = () =>
  useHRMutation(({ id, ...body }: { id: string; name?: string; close?: boolean }) => api.patch<Accepted>(`/hr/departments/${id}`, body), [
    HR_ALL,
  ]);
export const useUpdateLeaveType = () =>
  useHRMutation(({ id, ...body }: { id: number; name: string; default_quota: number }) => api.patch(`/hr/leave-types/${id}`, body), [
    HR_ALL,
  ]);
export const useDeleteLeaveType = () => useHRMutation((id: number) => api.del(`/hr/leave-types/${id}`), [HR_ALL]);
export const useUpdateBonusType = () =>
  useHRMutation(({ id, body }: { id: string; body: BonusTypeInput }) => api.put(`/hr/bonus-types/${id}`, body), [HR_ALL]);
export const useUpdateHoliday = () =>
  useHRMutation(
    ({ id, ...body }: { id: string; name: string; days: number; valid_from: string; valid_to: string } & HolidayEligibility) =>
      api.put(`/hr/public-holidays/${id}`, body),
    [HR_ALL],
  );
export const useDeleteHoliday = () => useHRMutation((id: string) => api.del(`/hr/public-holidays/${id}`), [HR_ALL]);
export const useDeleteScanner = () => useHRMutation((id: string) => api.del(`/hr/scanners/${id}`), [hrKeys.scanners, hrKeys.propertiesAll]);
export const useSaveScannerSettings = () =>
  useHRMutation((adms_server: string) => api.put<{ adms_server: string }>("/hr/scanner-settings", { adms_server }), [hrKeys.scannerSettings]);
export const useSetPropertyActive = () =>
  useHRMutation(({ id, is_active }: { id: string; is_active: boolean }) => api.patch(`/hr/properties/${id}/active`, { is_active }), [
    ["hr", "properties"],
  ]);

// ── pay periods: the days a payroll month pays (e.g. 26 Nov → 25 Dec) ──
export type PayPeriod = { month: string; start: string; end: string; days: number; saved: boolean };
export type PayPeriodInfo = { period: PayPeriod; prev: PayPeriod; next: PayPeriod; start_day: number; editable: boolean };
export const usePayPeriod = (month: string) =>
  useQuery({ queryKey: ["hr", "pay-period", month], queryFn: () => api.get<PayPeriodInfo>(`/hr/pay-period?month=${month}`) });
export const useSavePayPeriod = () =>
  useHRMutation((b: { month: string; start: string; end: string }) => api.put("/hr/pay-period", b), [HR_ALL]);
export const useResetPayPeriod = () => useHRMutation((month: string) => api.del(`/hr/pay-period?month=${month}`), [HR_ALL]);
export const useSavePayStartDay = () => useHRMutation((day: number) => api.put("/hr/pay-period/start-day", { day }), [HR_ALL]);
