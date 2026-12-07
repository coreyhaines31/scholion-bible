"use client";
import { useEffect } from "react";
export function OfflineRegistration() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    )
      return;
    const register = () =>
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => {
          /* Settings exposes registration errors without interrupting reading. */
        });
    if ("requestIdleCallback" in window) {
      const idle = window.requestIdleCallback(register, { timeout: 3000 });
      return () => window.cancelIdleCallback(idle);
    }
    const timer = setTimeout(register, 1500);
    return () => clearTimeout(timer);
  }, []);
  return null;
}
