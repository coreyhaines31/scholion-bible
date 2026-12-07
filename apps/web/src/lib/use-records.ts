"use client";
import { useEffect, useState } from "react";
import { readRecords, type StudyRecord } from "./storage";
export function useRecords<T extends StudyRecord>(
  type: T["type"] | "all",
  includeArchived = false,
) {
  const [records, setRecords] = useState<T[]>([]),
    [error, setError] = useState(""),
    [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    function load() {
      readRecords<T>(type, includeArchived).then(
        (value) => {
          if (active) {
            setRecords(value);
            setError("");
            setLoaded(true);
          }
        },
        () => {
          if (active) {
            setError(
              "Browser storage is unavailable. Try a browser that allows local storage.",
            );
            setLoaded(true);
          }
        },
      );
    }
    load();
    window.addEventListener("scholion-data", load);
    window.addEventListener("focus", load);
    return () => {
      active = false;
      window.removeEventListener("scholion-data", load);
      window.removeEventListener("focus", load);
    };
  }, [type, includeArchived]);
  return { records, error, loaded };
}
