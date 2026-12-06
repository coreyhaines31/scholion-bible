"use client";
import { useEffect, useState } from "react";
import { readRecords, type StudyRecord } from "./storage";
export function useRecords<T extends StudyRecord>(type: T["type"]) {
  const [records, setRecords] = useState<T[]>([]), [error, setError] = useState("");
  useEffect(() => { let active = true; function load() { readRecords<T>(type).then(value => { if (active) { setRecords(value); setError(""); } }, () => { if (active) setError("Browser storage is unavailable. Export a backup when storage becomes available."); }); } load(); window.addEventListener("scholion-data", load); return () => { active = false; window.removeEventListener("scholion-data", load); }; }, [type]);
  return { records, error };
}
