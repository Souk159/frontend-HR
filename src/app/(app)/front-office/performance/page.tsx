"use client";

import { PmsPerfView } from "@/features/executive/PmsPerfView";
import { useFoProp } from "@/features/frontoffice/api";

/** v249 fo-perf: the desk's own resort — occupancy, ADR, RevPAR and revenue by channel. */
export default function FoPerformance() {
  const prop = useFoProp();
  return prop ? <PmsPerfView fixed={prop} /> : null;
}
