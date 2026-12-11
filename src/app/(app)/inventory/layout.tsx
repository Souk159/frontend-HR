import type { ReactNode } from "react";
import { InventoryShell } from "./InventoryShell";

export default function InventoryLayout({ children }: { children: ReactNode }) {
  return <InventoryShell>{children}</InventoryShell>;
}
