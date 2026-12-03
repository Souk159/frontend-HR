/** Line icons for the HR sidebar and header (24×24, stroke = currentColor). */
const PATHS: Record<string, string> = {
  "/hr/dashboard": "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  "/hr/directory": "M16 20v-1a4 4 0 0 0-8 0v1M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-1a3 3 0 0 0-3-3M17 5.5a3 3 0 0 1 0 5.6M3 20v-1a3 3 0 0 1 3-3M7 5.5a3 3 0 0 0 0 5.6",
  "/hr/employee-status": "M9 3h6v3H9zM7 5H5v16h14V5h-2M9 13l2 2 4-4",
  "/hr/resigned": "M14 4H6v16h8M10 12h10M17 9l3 3-3 3",
  "/hr/years-of-service": "M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14L7 21l5-3 5 3-1.5-7",
  "/hr/org-structure": "M10 3h4v4h-4zM3 17h5v4H3zM16 17h5v4h-5zM12 7v4M5.5 17v-3h13v3",
  "/hr/overview": "M4 20V10M10 20V4M16 20v-7M21 20H3",
  "/hr/attendance": "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  "/hr/attendance-month": "M4 5h16v15H4zM4 9h16M8 3v4M16 3v4M8 13h2M12 13h2M16 13h1M8 16.5h2M12 16.5h2",
  "/hr/overtime": "M6 3h12M6 21h12M7 3v3l5 6-5 6v3M17 3v3l-5 6 5 6v3",
  "/hr/cross-help": "M4 8h14l-3-3M20 16H6l3 3",
  "/hr/cross-help-history": "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 8v4l3 2",
  "/hr/manual-hours": "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
  "/hr/part-time": "M15 20v-1a4 4 0 0 0-8 0v1M11 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19 8v6M16 11h6",
  "/hr/leave": "M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9zM12 12v7a2 2 0 0 0 4 0",
  "/hr/leave-quota": "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h3M8 17h6",
  "/hr/public-holiday": "M5 21V4M5 4h12l-2 4 2 4H5",
  "/hr/payroll": "M3 7h18v12H3zM3 7l2-3h14l2 3M16 13h2",
  "/hr/service-charge": "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  "/hr/service-charge-manual": "M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 10v4M18 10v4",
  "/hr/bonus-types": "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0",
  "/hr/meal-quota": "M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-2 6 0 8v10",
  "/hr/cost-labels": "M3 12V3h9l9 9-9 9zM7.5 7.5h.01",
  "/hr/approvals": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6",
  "/hr/approval-history": "M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2",
  "/hr/approval-rule": "M12 3v18M7 21h10M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z",
  "/hr/work-rules": "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M14 4v4M8 10v4M16 16v4",
  "/hr/accounts": "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  "/hr/access": "M8 19a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM11 12l9-9M17 6l2 2M15 8l2 2",
  "/hr/scanners": "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 10h.01M15 10h.01M9 15c1.5 1.5 4.5 1.5 6 0",
  // interface
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5",
  menu: "M4 7h16M4 12h16M4 17h16",
  bell: "M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0",
  lock: "M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3",
  logout: "M10 4H5v16h5M14 8l4 4-4 4M9 12h9",
  collapse: "M15 6l-6 6 6 6",
  expand: "M9 6l6 6-6 6",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
  pin: "M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
};

export function NavIcon({ name, size = 20 }: { name: string; size?: number }) {
  const d = PATHS[name] ?? PATHS["/hr/dashboard"];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
