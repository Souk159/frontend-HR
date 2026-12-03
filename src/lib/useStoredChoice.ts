"use client";

import { useSyncExternalStore } from "react";

// A small value kept on this computer (localStorage), read without a server/browser
// mismatch: the server render uses `fallback`, the browser then shows the stored one.
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage off
  }
}

export function writeStored(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage off: not remembered */
  }
  notify();
}

/** The stored value of `key` (or what `read` derives), `fallback` on the server. */
export function useStoredChoice<T>(read: () => T, fallback: T): T {
  return useSyncExternalStore(subscribe, read, () => fallback);
}

/** Tell every useStoredChoice reader that something they derive from changed. */
export const storedChanged = notify;
