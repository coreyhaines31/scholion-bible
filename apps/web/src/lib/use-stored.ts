"use client";
import { useCallback, useSyncExternalStore } from "react";

/**
 * Reads one raw value from local or tab storage and re-renders when it
 * changes here (via `event`) or in another tab. Server renders and blocked
 * storage both see null, so callers render their default state.
 */
export function useStored(
  key: string,
  event: string,
  area: "local" | "session" = "local",
) {
  const subscribe = useCallback(
    (callback: () => void) => {
      window.addEventListener("storage", callback);
      window.addEventListener(event, callback);
      return () => {
        window.removeEventListener("storage", callback);
        window.removeEventListener(event, callback);
      };
    },
    [event],
  );
  const snapshot = useCallback(() => {
    try {
      return (area === "local" ? localStorage : sessionStorage).getItem(key);
    } catch {
      return null;
    }
  }, [key, area]);
  return useSyncExternalStore(subscribe, snapshot, () => null);
}

export function store(
  key: string,
  value: string | null,
  event: string,
  area: "local" | "session" = "local",
) {
  try {
    const storage = area === "local" ? localStorage : sessionStorage;
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
  } catch {
    /* Blocked storage keeps the default in place. */
  }
  window.dispatchEvent(new Event(event));
}
