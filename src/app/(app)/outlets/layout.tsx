import type { ReactNode } from "react";
import { OutletsShell } from "./OutletsShell";

export default function OutletsLayout({ children }: { children: ReactNode }) {
  return <OutletsShell>{children}</OutletsShell>;
}
