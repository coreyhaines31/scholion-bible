import "fake-indexeddb/auto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  getRecord,
  insertRecordIfMissing,
  readRecords,
  updateSavedPlan,
  type SavedPlan,
} from "./storage";
import { planDays } from "./plan-engine";
beforeAll(() => {
  vi.stubGlobal("window", new EventTarget());
});
describe("browser plan persistence", () => {
  it("serializes concurrent progress updates without losing a completed day", async () => {
    const spec = {
      version: 1 as const,
      name: "Storage check",
      ranges: [{ start: 0, end: 2 }],
      chaptersPerDay: 1,
      daysPerWeek: 7,
    };
    const plan: SavedPlan = {
      id: "plan:storage-check",
      type: "plan",
      spec,
      days: planDays(spec),
      completed: [],
      modifiedAt: "2026-12-06T20:00:00.000Z",
    };
    await insertRecordIfMissing(plan);
    await Promise.all(
      [0, 1].map((index) =>
        updateSavedPlan(plan.id, (current) => ({
          ...current,
          completed: [...current.completed, index],
        })),
      ),
    );
    expect(((await getRecord(plan.id)) as SavedPlan).completed).toEqual([0, 1]);
    await insertRecordIfMissing(plan);
    expect(
      (await readRecords<SavedPlan>("plan")).find(
        (record) => record.id === plan.id,
      )?.completed,
    ).toEqual([0, 1]);
  });
});
