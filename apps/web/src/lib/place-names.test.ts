import { describe, expect, it } from "vitest";
import type { PackedToken } from "./model";
import {
  findPlaceMentions,
  groupPlaces,
  markPlaces,
  placeMatchers,
  placeNames,
} from "./place-names";

const token = (id: number, english: string) =>
  [
    id,
    id,
    "חֹרֵב",
    "ḥō·rêḇ",
    "N-proper-fs",
    ["H2722"],
    english,
    null,
    null,
    ["H2722"],
    [],
    null,
    "hebrew",
    null,
  ] as PackedToken;

describe("place names", () => {
  it("drops source numbering, adds a mountain's bare name, and skips short names", () => {
    expect(placeNames("Beersheba 1")).toEqual(["Beersheba"]);
    expect(placeNames("Mount Horeb")).toEqual(["Mount Horeb", "Horeb"]);
    expect(placeNames("Mount of Olives")).toEqual(["Mount of Olives"]);
    expect(placeNames("Dan")).toEqual([]);
    expect(placeNames("Ur 2")).toEqual([]);
  });

  it("matches whole, case-sensitive words only in the verses the source lists", () => {
    const matchers = placeMatchers([
      { id: "horeb", name: "Mount Horeb", verses: [8] },
      { id: "athens", name: "Athens", verses: [15, 16] },
    ]);
    const text = "to Horeb, the mountain of God.";
    expect(findPlaceMentions(text, 8, matchers)).toEqual([
      { start: 3, end: 8, place: "horeb" },
    ]);
    // Not a reference verse for this place: a namesake elsewhere stays plain.
    expect(findPlaceMentions(text, 9, matchers)).toEqual([]);
    // Part of a longer word, or lower-case, is not the place.
    expect(findPlaceMentions("the Athenians and athens", 15, matchers)).toEqual(
      [],
    );
    expect(findPlaceMentions("in Athens’ market", 16, matchers)).toEqual([
      { start: 3, end: 9, place: "athens" },
    ]);
  });

  it("prefers the longer name and never overlaps two mentions", () => {
    const matchers = placeMatchers([
      { id: "horeb", name: "Mount Horeb", verses: [1] },
    ]);
    expect(findPlaceMentions("at Mount Horeb and Horeb", 1, matchers)).toEqual([
      { start: 3, end: 14, place: "horeb" },
      { start: 19, end: 24, place: "horeb" },
    ]);
  });

  it("counts offsets in code points, like the word alignment", () => {
    const matchers = placeMatchers([{ id: "zion", name: "Zion", verses: [1] }]);
    expect(findPlaceMentions("😀 Zion", 1, matchers)).toEqual([
      { start: 2, end: 6, place: "zion" },
    ]);
  });

  it("splits aligned words at place boundaries without losing neighboring tokens", () => {
    const of = token(1, "of"),
      horeb = token(2, "Horeb");
    const pieces = markPlaces(
      [
        { text: "went " },
        { text: "to Horeb", token: horeb },
        { text: ", the mount " },
        { text: "of", token: of },
      ],
      [{ start: 8, end: 13, place: "horeb" }],
    );
    expect(pieces.map((piece) => [piece.text, piece.place])).toEqual([
      ["went ", undefined],
      ["to ", undefined],
      ["Horeb", "horeb"],
      [", the mount ", undefined],
      ["of", undefined],
    ]);
    expect(pieces[1].token).toBe(horeb);
    expect(pieces[4].token).toBe(of);
    const groups = groupPlaces(pieces);
    expect(groups.filter((group) => group.kind === "place")).toEqual([
      { kind: "place", place: "horeb", text: "Horeb", token: horeb },
    ]);
  });

  it("joins a multi-word mention spanning several segments into one control", () => {
    const groups = groupPlaces(
      markPlaces(
        [{ text: "on Mount " }, { text: "Horeb", token: token(3, "Horeb") }],
        [{ start: 3, end: 14, place: "horeb" }],
      ),
    );
    expect(groups.at(-1)).toMatchObject({
      kind: "place",
      text: "Mount Horeb",
    });
    expect(groups).toHaveLength(2);
  });
});
