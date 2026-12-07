"use client";

import { useUrlParameter } from "@/lib/use-url-parameter";
import { roundThreeConcepts, RoundThreeLockup } from "./round-three-marks";

export function DevelopmentLogo() {
  const requested = useUrlParameter("identity");
  const concept =
    process.env.NODE_ENV === "development" && requested !== "colophon"
      ? roundThreeConcepts.find((item) => item.id === requested)
      : undefined;
  return concept ? (
    <RoundThreeLockup id={concept.id} />
  ) : (
    <span className="toolbar-brand-art" aria-hidden="true" />
  );
}
