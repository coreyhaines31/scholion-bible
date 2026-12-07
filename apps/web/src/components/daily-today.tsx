"use client";
import { useSyncExternalStore } from "react";
import { dailySelection, type DailySelection } from "@/lib/daily";
import { DailyDiscovery } from "./daily-discovery";
function subscribe(listener: () => void) {
  const timer = window.setInterval(listener, 60000);
  return () => window.clearInterval(timer);
}
export function DailyToday({ initial }: { initial: DailySelection }) {
  const date = useSyncExternalStore(
    subscribe,
    () => new Date().toISOString().slice(0, 10),
    () => initial.date,
  );
  return (
    <DailyDiscovery selection={dailySelection(date)} showHeading={false} />
  );
}
