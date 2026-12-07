import { describe, expect, it } from "vitest";
import {
  catchUpDays,
  decodePlan,
  encodePlan,
  planDays,
  type PublicPlan,
  type PlanSpec,
} from "./plan-engine";
import plans from "../../../../data/packs/plans.json";
describe("portable plan fallback", () => {
  it("covers every selected chapter once with the named reading counts", () => {
    const presets = plans as PublicPlan[];
    expect(presets.map((plan) => planDays(plan.spec).length)).toEqual([
      7, 21, 10, 90, 365, 6,
    ]);
    const whole = planDays(presets[4].spec).flatMap((day) =>
      day.chapters.map((chapter) => `${chapter.book}.${chapter.chapter}`),
    );
    expect(whole).toHaveLength(1189);
    expect(new Set(whole).size).toBe(1189);
    for (const plan of presets)
      expect(decodePlan(encodePlan(plan.spec))).toEqual(plan.spec);
  });
  it("schedules weekdays through DST and preserves completed readings during catch-up", () => {
    const spec: PlanSpec = {
      version: 1,
      name: "A quiet week",
      ranges: [{ start: 0, end: 3 }],
      chaptersPerDay: 1,
      daysPerWeek: 3,
      startDate: "2027-03-12",
    };
    expect(planDays(spec).map((day) => day.date)).toEqual([
      "2027-03-12",
      "2027-03-15",
      "2027-03-17",
      "2027-03-19",
    ]);
    expect(catchUpDays(spec, [0], "2027-03-22").map((day) => day.date)).toEqual(
      ["2027-03-12", "2027-03-22", "2027-03-24", "2027-03-26"],
    );
    expect(() => planDays({ ...spec, startDate: "2027-02-30" })).toThrow();
    expect(() => planDays({ ...spec, tracking: "private" })).toThrow();
    expect(() => planDays({ ...spec, targetDays: 5 })).toThrow();
    expect(() => decodePlan("sch1.invalid!")).toThrow();
  });
});
