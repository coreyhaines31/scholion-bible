import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import type { CommentaryChapter } from "./model";
import { passageHeading } from "./commentary";

it("uses Henry’s passage heading rather than the book introduction", () => {
  const { sections } = JSON.parse(
    readFileSync("../../data/packs/commentary/john/1.json", "utf8"),
  ) as CommentaryChapter;
  expect(passageHeading(sections[0])).toBe("The Divinity of Christ.");
  expect(passageHeading(sections[1])).toBe(sections[1].title);
  expect(
    passageHeading({ ...sections[0], headings: [], title: "Verse 1" }),
  ).toBe("Verse 1");
});
