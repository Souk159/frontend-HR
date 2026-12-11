import type { ReactNode } from "react";
import { FrontOfficeShell } from "./FrontOfficeShell";

export default function FrontOfficeLayout({ children }: { children: ReactNode }) {
  return <FrontOfficeShell>{children}</FrontOfficeShell>;
}
