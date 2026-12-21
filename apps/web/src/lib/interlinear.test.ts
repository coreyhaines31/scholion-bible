import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { interlinearVerse } from "./interlinear";
import type { LanguageChapter } from "./model";

const chapter = (book: string, number: number) =>
  JSON.parse(
    readFileSync(
      new URL(
        `../../../../data/packs/language/${book}/${number}.json`,
        import.meta.url,
      ),
      "utf8",
    ),
  ) as LanguageChapter;

describe("interlinear order", () => {
  it("reads Hebrew in source order, right to left, not in English alignment order", () => {
    const verse = interlinearVerse(chapter("genesis", 1).verses[0].tokens);
    expect(verse.direction).toBe("rtl");
    expect(verse.lang).toBe("he");
    // English says "In the beginning God created"; Hebrew puts the verb second.
    expect(verse.words.slice(0, 3).map((word) => word.gloss)).toEqual([
      "In the beginning",
      "created",
      "God",
    ]);
    expect(verse.words[0].strongs).toBe("H7225");
  });

  it("reads Greek left to right with transliteration and gloss", () => {
    const verse = interlinearVerse(chapter("john", 1).verses[0].tokens);
    expect(verse.direction).toBe("ltr");
    expect(
      verse.words
        .slice(0, 5)
        .map((word) => `${word.original}|${word.transliteration}`),
    ).toEqual(["Ἐν|En", "ἀρχῇ|archē", "ἦν|ēn", "ὁ|ho", "Λόγος|Logos"]);
  });

  it("returns no words for a verse without aligned tokens", () => {
    expect(interlinearVerse([]).words).toEqual([]);
  });
});
