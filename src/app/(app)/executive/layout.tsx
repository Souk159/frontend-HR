import type { ReactNode } from "react";
import { ExecutiveShell } from "./ExecutiveShell";

export default function ExecutiveLayout({ children }: { children: ReactNode }) {
  return <ExecutiveShell>{children}</ExecutiveShell>;
}
