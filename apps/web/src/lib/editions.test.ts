import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import {
  editions,
  translationIds,
  editionBooks,
  chapterNumbers,
  translationPassage,
  studyAvailable,
  neighborChapter,
  referenceHref,
  type Chapter,
} from "./model";
import { canonicalBible } from "./canonical";
import {
  createFallbackSearch,
  parseReferenceFallback,
} from "./search-fallback";
import {
  makeBackup,
  parseBackup,
  serializeBackup,
  recordSchema,
} from "./backup";

const root = resolve(process.cwd(), "../../data/packs");
it("keeps cross-references readable when the chosen edition lacks the passage", () => {
  expect(referenceHref("luke.11.32", "e2t")).toBe("/bible/bsb/luke/11#v32");
  expect(referenceHref("genesis.18.20", "e2t")).toBe(
    "/bible/bsb/genesis/18#v20",
  );
  expect(referenceHref("john.3.16", "jps")).toBe("/bible/bsb/john/3#v16");
  expect(referenceHref("jonah.1.2", "e2t")).toBe("/bible/e2t/jonah/1#v2");
  expect(referenceHref("john.3.16", "ylt")).toBe("/bible/ylt/john/3#v16");
});

it("routes partial editions and additional books only to published chapters", () => {
  expect(translationIds).toHaveLength(72);
  expect(canonicalBible("weymouth", "genesis", "1")).toBeNull();
  expect(canonicalBible("dra", "tobit", "1")?.path).toBe("/bible/dra/tobit/1");
  expect(translationPassage("weymouth", "genesis", 3)).toEqual({
    book: "matthew",
    chapter: 1,
  });
  const book = editionBooks("jps").at(-1)!;
  expect(neighborChapter(book, book.chapters, 1, "jps")).toBeNull();
  expect(studyAvailable("dra", "psalms")).toBe(false);
  expect(studyAvailable("web-a", "tobit")).toBe(false);
  expect(studyAvailable("ylt", "john")).toBe(true);
});

it("preserves lettered and additional-book annotations through both backup formats", () => {
  const backup = makeBackup([
    {
      id: "highlight:kjvcp:esther-greek.1.12a",
      type: "highlight",
      translation: "kjvcp",
      book: "esther-greek",
      chapter: 1,
      verse: 12,
      anchor: "12a",
      color: "rose",
      modifiedAt: "2026-12-07T00:00:00.000Z",
    },
    {
      id: "bookmark:kjva:tobit.1.1",
      type: "bookmark",
      translation: "kjva",
      book: "tobit",
      chapter: 1,
      verse: 1,
      modifiedAt: "2026-12-07T00:00:00.000Z",
    },
  ]);
  for (const format of ["json", "markdown"] as const)
    expect(parseBackup(serializeBackup(backup, format))).toEqual(backup);
  expect(serializeBackup(backup, "markdown")).toContain("Esther (Greek) 1:12a");
  expect(() =>
    recordSchema.parse({ ...backup.records[0], translation: undefined }),
  ).toThrow();
});

it("searches additional books and source anchors without a KJV-only filter", () => {
  expect(() => parseReferenceFallback("love")).toThrow();
  expect(parseReferenceFallback("revalation 21").chapter).toBe(21);
  const available = editionBooks("dra");
  expect(
    parseReferenceFallback("Esther Greek 1:12a", editionBooks("kjvcp")).anchor,
  ).toBe("12a");
  expect(() => parseReferenceFallback("Daniel 3:50a", available)).toThrow();
  expect(() =>
    parseReferenceFallback("Genesis 1", editionBooks("weymouth")),
  ).toThrow();
  const search = createFallbackSearch(
    [
      {
        book: 67,
        chapter: 1,
        verse: 1,
        anchor: "1",
        text: "The book of Tobit.",
      },
    ],
    available,
  );
  expect(search("Tobit book:tobit", { testament: "DC" }).total).toBe(1);
  expect(search("Tobit", { testament: "NT" }).total).toBe(0);
});

it("validates every imported chapter against its edition catalog", () => {
  const errors: string[] = [];
  for (const id of translationIds.filter((id) =>
    editions[id].sourceId.startsWith("english-"),
  )) {
    let chapters = 0,
      textRows = 0;
    for (const book of editionBooks(id))
      for (const chapter of chapterNumbers(book)) {
        const data = JSON.parse(
          readFileSync(
            resolve(root, `translations/${id}/${book.slug}/${chapter}.json`),
            "utf8",
          ),
        ) as Chapter;
        const anchors = data.verses.map((v) => v.anchor ?? String(v.verse));
        if (
          data.translation !== id ||
          data.book !== book.slug ||
          data.chapter !== chapter ||
          new Set(anchors).size !== anchors.length ||
          data.verses.some((row) =>
            /x-occurrence=|x-strong=|\\zaln-|<w\b/.test(row.text),
          )
        )
          errors.push(`${id}/${book.slug}/${chapter}`);
        chapters++;
        textRows += data.verses.filter((row) => row.text).length;
      }
    if (
      chapters !== editions[id].chapterCount ||
      textRows !== editions[id].verseCount
    )
      errors.push(`${id}: coverage totals`);
  }
  expect(errors).toEqual([]);
}, 120000);
