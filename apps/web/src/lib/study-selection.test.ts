import { expect, it } from "vitest";
import type { PackedToken } from "./model";
import {
  clearsSelection,
  isCurrentStudy,
  isDismissSwipe,
  type StudyState,
} from "./study-selection";

const token = (id: number) =>
  [
    id,
    1,
    "οἱ",
    "hoi",
    "G3588",
    [],
    "those",
    null,
    null,
    [],
    [],
    null,
    "greek",
    null,
  ] as PackedToken;
const word: StudyState = {
  visible: true,
  tab: "word",
  verse: 6,
  token: token(40),
};

it("clears when the selected word is chosen again", () => {
  expect(isCurrentStudy(word, { kind: "word", token: token(40) })).toBe(true);
  expect(isCurrentStudy(word, { kind: "word", token: token(41) })).toBe(false);
});

it("selects again after the panel was closed", () => {
  expect(
    isCurrentStudy(
      { ...word, visible: false },
      { kind: "word", token: token(40) },
    ),
  ).toBe(false);
  expect(isCurrentStudy(null, { kind: "word", token: token(40) })).toBe(false);
});

it("only toggles what the panel shows", () => {
  // A verse number opens notes, so it toggles notes but opens notes from the word view.
  expect(isCurrentStudy(word, { kind: "verse", anchor: "6" })).toBe(false);
  const notes = { ...word, tab: "notes" };
  expect(isCurrentStudy(notes, { kind: "verse", anchor: "6" })).toBe(true);
  expect(isCurrentStudy(notes, { kind: "verse", anchor: "7" })).toBe(false);
  // The Study overview is also a verse view.
  const overview = { ...word, tab: "study" };
  expect(isCurrentStudy(overview, { kind: "verse", anchor: "6" })).toBe(true);
  expect(isCurrentStudy(overview, { kind: "verse", anchor: "7" })).toBe(false);
  // The word view toggles by token, so the same token on the notes view opens words.
  expect(isCurrentStudy(notes, { kind: "word", token: token(40) })).toBe(false);
  // Split verses compare by anchor, not by number.
  const split = { ...notes, anchor: "6a" };
  expect(isCurrentStudy(split, { kind: "verse", anchor: "6a" })).toBe(true);
  expect(isCurrentStudy(split, { kind: "verse", anchor: "6" })).toBe(false);
});

it("clears on plain reading space but not on controls or text drags", () => {
  const at = (controls: boolean) => ({ closest: () => (controls ? {} : null) });
  expect(clearsSelection(at(false), false)).toBe(true);
  expect(clearsSelection(at(true), false)).toBe(false);
  expect(clearsSelection(at(false), true)).toBe(false);
  expect(clearsSelection(null, false)).toBe(false);
});

it("dismisses the sheet on a clear downward swipe", () => {
  expect(isDismissSwipe(80, 10)).toBe(true);
  expect(isDismissSwipe(40, 0)).toBe(false);
  expect(isDismissSwipe(-120, 0)).toBe(false);
  expect(isDismissSwipe(90, 80)).toBe(false);
});
