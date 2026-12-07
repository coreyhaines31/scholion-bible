import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createFallbackSearch,
  parseReferenceFallback,
  type CorpusVerse,
} from "./search-fallback";
const corpus = JSON.parse(
  readFileSync(
    resolve(import.meta.dirname, "../../../../data/packs/search/bsb.json"),
    "utf8",
  ),
) as CorpusVerse[];
const search = createFallbackSearch(corpus);
describe("search without WASM", () => {
  it("matches the actual core corpus counts for English, phrases, lexical IDs, and exact lemmas", () => {
    for (const [query, total] of [
      ["light", 199],
      ['"in the beginning"', 5],
      ["love -world book:john", 18],
      ["G3056", 318],
      ["H7225", 49],
      ["lemma:λόγος", 317],
    ] as const)
      expect(search(query).total, query).toBe(total);
    expect(search("G3056", { offset: 40, limit: 40 }).hits).toHaveLength(40);
    expect(search("G3056", { testament: "OT" }).total).toBe(0);
    expect(() => search('"unfinished')).toThrow("quotation");
  });
  it("parses common references and rejects out-of-range verses", () => {
    expect(parseReferenceFallback("jn 3:16")).toMatchObject({
      book: 43,
      chapter: 3,
      verse: 16,
    });
    expect(parseReferenceFallback("1co13")).toMatchObject({
      book: 46,
      chapter: 13,
    });
    expect(parseReferenceFallback("revalation 21")).toMatchObject({
      book: 66,
      chapter: 21,
    });
    expect(parseReferenceFallback("II Corinthians 4:6")).toMatchObject({
      book: 47,
      chapter: 4,
      verse: 6,
    });
    for (const query of [
      "John 1:52",
      "Psalm 119:177",
      "John 3:18-16",
      "4John 1",
    ])
      expect(() => parseReferenceFallback(query), query).toThrow();
  });
});
