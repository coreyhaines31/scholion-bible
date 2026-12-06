import { expect, it } from "vitest";
import { analyticsPath, configuredAnalytics } from "./analytics-policy";
it("excludes personal and arbitrary query state from measurement", () => {
  for (const path of [
    "/plans",
    "/plans/import",
    "/library",
    "/settings",
    "/search",
    "/today",
    "/brand-review",
    "/bible/bsb/john/1?note=private",
    "/bible/bsb/john/1#notes-1",
  ])
    expect(analyticsPath(path)).toBeNull();
  expect(analyticsPath("/bible/bsb/john/1")).toBe("/bible/bsb/john/1");
  expect(analyticsPath("/strongs/g3056")).toBe("/strongs/g3056");
  expect(
    configuredAnalytics({
      VERCEL_ENV: "preview",
      NEXT_PUBLIC_FATHOM_SITE_ID: "ABCDEFGH",
    }),
  ).toBeUndefined();
  expect(configuredAnalytics({ VERCEL_ENV: "production" })).toBeUndefined();
});
