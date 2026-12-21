import { describe, expect, it } from "vitest";
import {
  appendTrail,
  followReference,
  MAX_TRAIL,
  parseTrail,
  stopLabel,
  type TrailStop,
} from "./reference-trail";

const john = { book: "john", chapter: 1, verse: 1 },
  genesis = { book: "genesis", chapter: 1, verse: 1 },
  proverbs = { book: "proverbs", chapter: 8, verse: 22 },
  psalm = { book: "psalms", chapter: 33, verse: 6 };

describe("followed-reference trail", () => {
  it("starts at the verse the reader was studying and extends from the newest stop", () => {
    let trail = followReference([], john, genesis);
    expect(trail).toEqual([john, genesis]);
    trail = followReference(trail, genesis, proverbs);
    expect(trail.map(stopLabel)).toEqual([
      "John 1:1",
      "Genesis 1:1",
      "Proverbs 8:22",
    ]);
  });

  it("branches from an earlier stop by dropping the stops after it", () => {
    const trail = followReference([john, genesis, proverbs], genesis, psalm);
    expect(trail).toEqual([john, genesis, psalm]);
  });

  it("starts a new trail from a passage outside it and ignores a repeat", () => {
    expect(followReference([john, genesis], psalm, proverbs)).toEqual([
      psalm,
      proverbs,
    ]);
    expect(followReference([john, genesis], genesis, genesis)).toEqual([
      john,
      genesis,
    ]);
  });

  it("keeps only the most recent stops", () => {
    let trail: TrailStop[] = [];
    for (let verse = 1; verse <= MAX_TRAIL + 5; verse++)
      trail = followReference(
        trail,
        trail.at(-1) ?? { book: "psalms", chapter: 119, verse: 1 },
        { book: "psalms", chapter: 119, verse: verse + 1 },
      );
    expect(trail).toHaveLength(MAX_TRAIL);
    expect(trail.at(-1)?.verse).toBe(MAX_TRAIL + 6);
  });

  it("restores only a valid stored trail", () => {
    expect(parseTrail(JSON.stringify([john, genesis]))).toEqual([
      john,
      genesis,
    ]);
    expect(
      parseTrail(JSON.stringify([{ book: "john", chapter: 1, verse: 99 }])),
    ).toEqual([]);
    expect(parseTrail(JSON.stringify([{ ...john, extra: 1 }]))).toEqual([]);
    expect(parseTrail("nope")).toEqual([]);
  });

  it("appends the trail to an existing note as its own paragraph", () => {
    expect(appendTrail("My thought.  \n", [john, genesis])).toBe(
      "My thought.\n\nReference trail: John 1:1 → Genesis 1:1",
    );
    expect(appendTrail("", [john, genesis])).toBe(
      "Reference trail: John 1:1 → Genesis 1:1",
    );
  });
});
