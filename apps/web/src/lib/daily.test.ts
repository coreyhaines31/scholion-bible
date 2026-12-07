import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import data from "../../../../data/packs/daily.json";
import { chooseOpening, dailySelection, popularOpenings } from "./daily";
import { books } from "./model";
describe("daily reading and opening rotation", () => {
  it("keeps the same verse and fact throughout a date, then advances both", () => {
    expect(dailySelection("2026-12-06")).toEqual(dailySelection("2026-12-06"));
    expect(dailySelection("2026-12-07").verse.reference).not.toBe(
      dailySelection("2026-12-06").verse.reference,
    );
    expect(dailySelection("2026-12-07").fact.id).not.toBe(
      dailySelection("2026-12-06").fact.id,
    );
    expect(() => dailySelection("2026-02-30")).toThrow();
    for (const opening of popularOpenings)
      expect(
        chooseOpening(`${opening.book}.${opening.chapter}`, () => 0),
      ).not.toEqual(opening);
  });
  it("uses exact BSB source text and valid passage references for every daily item", () => {
    for (const verse of data.verses) {
      const chapter = JSON.parse(
        readFileSync(
          resolve(
            import.meta.dirname,
            `../../../../data/packs/translations/bsb/${verse.book}/${verse.chapter}.json`,
          ),
          "utf8",
        ),
      );
      expect(
        chapter.verses.find(
          (row: { verse: number }) => row.verse === verse.verse,
        )?.text,
      ).toBe(verse.text);
    }
    for (const fact of data.facts)
      for (const reference of fact.references) {
        const [slug, chapter, verse] = reference.split(".");
        expect(Number(verse)).toBeLessThanOrEqual(
          books.find((book) => book.slug === slug)!.verseCounts[
            Number(chapter) - 1
          ],
        );
      }
    expect(books.find((book) => book.slug === "psalms")!.verseCounts[118]).toBe(
      176,
    );
    expect(
      books.slice(39, 43).reduce((sum, book) => sum + book.chapters, 0),
    ).toBe(89);
  });
});
