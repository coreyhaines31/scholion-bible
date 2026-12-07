import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(process.cwd(), "../../data/packs");
const read = (path: string) =>
  JSON.parse(readFileSync(resolve(root, path), "utf8"));
type Verse = { verse: number; text: string; sourceReference?: string };
type Chapter = { verses: Verse[] };
type Group = {
  entries: { id: string }[];
  occurrences: number;
  verseCount: number;
  references: string[];
};

describe("the shipped source collection", () => {
  it("preserves the complete common verse grid in every translation", () => {
    const books = read("books.json") as { slug: string; chapters: number }[];
    expect(books).toHaveLength(66);
    expect(books.reduce((sum, book) => sum + book.chapters, 0)).toBe(1189);
    for (const translation of ["bsb", "kjv", "web"]) {
      let count = 0;
      for (const book of books) {
        for (let chapter = 1; chapter <= book.chapters; chapter++) {
          const data = read(
            `translations/${translation}/${book.slug}/${chapter}.json`,
          ) as Chapter;
          const baseline = read(
            `translations/kjv/${book.slug}/${chapter}.json`,
          ) as Chapter;
          expect(data.verses.map((v) => v.verse)).toEqual(
            baseline.verses.map((v) => v.verse),
          );
          count += data.verses.length;
        }
      }
      expect(count).toBe(31102);
    }
  });

  it("retains original WEB reference metadata for the mapped doxology", () => {
    const chapter = read("translations/web/romans/16.json") as Chapter;
    expect(chapter.verses.find((v) => v.verse === 27)?.sourceReference).toBe(
      "Romans 14:26",
    );
    expect(chapter.verses.find((v) => v.verse === 27)?.text).toContain("God");
  });

  it("keeps unused lexical entries without inventing BSB occurrences", () => {
    const greek = read("lexicon/greek.json") as Record<string, Group>;
    const hebrew = read("lexicon/hebrew.json") as Record<string, Group>;
    expect(Object.keys(greek).length + Object.keys(hebrew).length).toBe(19570);
    expect(
      [...Object.values(greek), ...Object.values(hebrew)].reduce(
        (n, group) => n + group.entries.length,
        0,
      ),
    ).toBe(22717);
    expect(greek.G1002.occurrences).toBe(0);
    expect(greek.G1002.references).toEqual([]);
    expect(greek.G3056.occurrences).toBe(331);
    expect(greek.G3056.verseCount).toBe(318);
  });

  it("anchors every cross-reference range to real canonical verses", () => {
    const books = read("books.json") as { slug: string; chapters: number }[];
    const canonical = new Map<string, number>();
    for (const [index, book] of books.entries()) {
      for (let chapter = 1; chapter <= book.chapters; chapter++) {
        for (const verse of (
          read(`translations/kjv/${book.slug}/${chapter}.json`) as Chapter
        ).verses) {
          canonical.set(
            `${index + 1}.${chapter}.${verse.verse}`,
            canonical.size,
          );
        }
      }
    }
    let count = 0;
    const invalid: string[] = [];
    for (const [index, book] of books.entries()) {
      for (let chapter = 1; chapter <= book.chapters; chapter++) {
        const data = read(`crossrefs/${book.slug}/${chapter}.json`) as {
          verses: Record<string, number[][]>;
        };
        for (const [verse, references] of Object.entries(data.verses)) {
          if (!canonical.has(`${index + 1}.${chapter}.${verse}`))
            invalid.push("source");
          for (const ref of references) {
            const start = canonical.get(ref.slice(0, 3).join("."));
            const end = canonical.get(ref.slice(3, 6).join("."));
            if (
              start === undefined ||
              end === undefined ||
              end < start ||
              !Number.isInteger(ref[6])
            )
              invalid.push(ref.join("."));
            count++;
          }
        }
      }
    }
    expect(invalid).toEqual([]);
    expect(count).toBe(344799);
  });

  it("retains Matthew Henry text anchored to the requested passage", () => {
    for (const [book, chapter, verse] of [
      ["genesis", 1, 1],
      ["psalms", 23, 1],
      ["john", 3, 16],
    ] as const) {
      const data = read(`commentary/${book}/${chapter}.json`) as {
        sourceId: string;
        sections: {
          startVerse: number;
          endVerse: number;
          paragraphs: string[];
        }[];
      };
      expect(data.sourceId).toBe("mhc");
      const section = data.sections.find(
        (section) => section.startVerse <= verse && section.endVerse >= verse,
      );
      expect(section).toBeDefined();
      expect(section!.paragraphs.join("\n").length).toBeGreaterThan(500);
      expect(section!.paragraphs.join("\n")).not.toContain("<p>");
    }
  });

  it("keeps OSM-derived coordinates separate and preserves unknown locations", () => {
    type Place = {
      latitude: number | null;
      longitude: number | null;
      osmDerivedFields: string[];
    };
    const main = read("places/places.json") as Place[];
    const osm = read("places/places-osm.json") as Place[];
    expect(main).toHaveLength(1322);
    expect(osm).toHaveLength(20);
    expect(main.every((place) => place.osmDerivedFields.length === 0)).toBe(
      true,
    );
    expect(osm.every((place) => place.osmDerivedFields.length > 0)).toBe(true);
    expect(
      [...main, ...osm].filter((place) => place.latitude === null),
    ).toHaveLength(7);
    for (const place of [...main, ...osm]) {
      if (place.latitude !== null) {
        expect(Math.abs(place.latitude)).toBeLessThanOrEqual(90);
        expect(Math.abs(place.longitude!)).toBeLessThanOrEqual(180);
      }
    }
  });

  it("ships only credited local artwork with explicit passage relationships", () => {
    type Art = {
      id: string;
      artist: string;
      image: string;
      sourceUrl: string;
      license: string;
      credit: string;
      date: string;
      passages: { relation: string; bookSlug: string }[];
    };
    const works = read("art.json") as Art[];
    expect(works).toHaveLength(13);
    for (const work of works) {
      expect(work.image).toMatch(/^art\/[a-z0-9-]+\.webp$/);
      expect(work.sourceUrl).toMatch(/^https:\/\//);
      expect(work.credit.length).toBeGreaterThan(10);
      expect(["Public Domain", "CC0-1.0"]).toContain(work.license);
      expect(
        work.passages.every(
          (p) => ["scene", "thematic"].includes(p.relation) && p.bookSlug,
        ),
      ).toBe(true);
    }
    expect(works.find((work) => work.artist === "Eugène Delacroix")?.date).toBe(
      "1853 or earlier",
    );
  });
});
