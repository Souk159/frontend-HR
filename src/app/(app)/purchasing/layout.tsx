import type { ReactNode } from "react";
import { PurchasingShell } from "./PurchasingShell";

export default function PurchasingLayout({ children }: { children: ReactNode }) {
  return <PurchasingShell>{children}</PurchasingShell>;
}
