import type { ReactNode } from "react";
import { HodShell } from "./HodShell";

export default function HodLayout({ children }: { children: ReactNode }) {
  return <HodShell>{children}</HodShell>;
}
