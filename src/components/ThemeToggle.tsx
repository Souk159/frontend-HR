"use client";

import { useEffect, useState } from "react";
import { tr } from "@/lib/i18n";
import { NavIcon } from "@/features/hr/NavIcon";

type Theme = "day" | "night";
const KEY = "yorsys.theme";

/** Day sky (sun) ↔ night sky (moon and stars). The choice is kept on this computer. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("day");
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "night" ? "night" : "day");
  }, []);
  function toggle() {
    const next: Theme = theme === "night" ? "day" : "night";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage off: not remembered */
    }
  }
  const label = theme === "night" ? tr("Daylight", "ໂໝດກາງເວັນ") : tr("Night", "ໂໝດກາງຄືນ");
  return (
    <button type="button" className="bell theme-toggle" onClick={toggle} title={label} aria-label={label}>
      <NavIcon name={theme === "night" ? "sun" : "moon"} />
    </button>
  );
}
