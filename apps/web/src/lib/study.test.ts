import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { alignedSegments, lexicalId } from "./study";
import type { Chapter, LanguageChapter } from "./model";
const root = resolve(import.meta.dirname, "../../../../data/packs");
describe("publisher word selection", () => {
  it("selects logos from the actual John 1:1 alignment without altering the English", () => {
    const chapter = JSON.parse(
      readFileSync(`${root}/translations/bsb/john/1.json`, "utf8"),
    ) as Chapter;
    const language = JSON.parse(
      readFileSync(`${root}/language/john/1.json`, "utf8"),
    ) as LanguageChapter;
    const segments = alignedSegments(
      chapter.verses[0].text,
      language.verses[0].tokens,
    );
    expect(segments.map((segment) => segment.text).join("")).toBe(
      chapter.verses[0].text,
    );
    const word = segments.find((segment) => segment.text === "Word");
    expect(word?.token?.[2]).toBe("Λόγος");
    expect(lexicalId(word!.token!)).toBe("G3056");
  });
  it("preserves every character when source ranges overlap or contain astral Unicode", () => {
    const token = [
      1,
      1,
      "א",
      "",
      "",
      ["H1"],
      "",
      2,
      3,
      [],
      [],
      null,
      "hebrew",
      null,
    ] as import("./model").PackedToken;
    const segments = alignedSegments("a😀b!", [token, [...token]]);
    expect(segments.map((segment) => segment.text).join("")).toBe("a😀b!");
    expect(segments.find((segment) => segment.token)?.text).toBe("b");
  });
});
