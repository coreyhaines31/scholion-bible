"use client";
import { useEffect } from "react";
export function OfflineRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => {
          /* Settings exposes registration errors without interrupting reading. */
        });
  }, []);
  return null;
}
