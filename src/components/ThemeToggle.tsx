"use client";

import { tr } from "@/lib/i18n";
import { NavIcon } from "@/features/hr/NavIcon";
import { storedChanged, useStoredChoice, writeStored } from "@/lib/useStoredChoice";

type Theme = "day" | "night";
const KEY = "yorsys.theme";

/** Day sky ↔ night sky. The choice is kept on this computer (layout.tsx sets it before the first paint). */
export function ThemeToggle() {
  const theme = useStoredChoice<Theme>(() => (document.documentElement.dataset.theme === "night" ? "night" : "day"), "day");
  function toggle() {
    const next: Theme = theme === "night" ? "day" : "night";
    document.documentElement.dataset.theme = next;
    writeStored(KEY, next);
    storedChanged();
  }
  const label = theme === "night" ? tr("Daylight", "ໂໝດກາງເວັນ") : tr("Night", "ໂໝດກາງຄືນ");
  return (
    <button type="button" className="bell theme-toggle" onClick={toggle} title={label} aria-label={label}>
      <NavIcon name={theme === "night" ? "sun" : "moon"} />
    </button>
  );
}
