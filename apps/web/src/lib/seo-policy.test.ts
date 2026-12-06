import { expect, it } from "vitest";
import { allowsIndexing, safeJsonLd } from "./seo-policy";
import { canonicalBible, canonicalLexicalId } from "./canonical";
it("requires production and an explicit indexing release flag", () => {
  expect(
    allowsIndexing({ VERCEL_ENV: "preview", SCHOLION_INDEXING: "enabled" }),
  ).toBe(false);
  expect(allowsIndexing({ VERCEL_ENV: "production" })).toBe(false);
  expect(
    allowsIndexing({ VERCEL_ENV: "production", SCHOLION_INDEXING: "enabled" }),
  ).toBe(true);
});
it("keeps original source strings from closing a JSON-LD script", () => {
  const value = { name: "</script><img src=x onerror=alert(1)>" };
  const output = safeJsonLd(value);
  expect(output).not.toContain("<");
  expect(JSON.parse(output)).toEqual(value);
});
it("normalizes supported edition, book, number, and lexical aliases without inventing invalid references", () => {
  expect(canonicalBible("WEB", "psalm", "023")?.path).toBe(
    "/bible/web/psalms/23",
  );
  expect(canonicalBible("bsb", "1co", "13")?.path).toBe(
    "/bible/bsb/1-corinthians/13",
  );
  expect(canonicalBible("bsb", "jn", "99")).toBeNull();
  expect(canonicalBible("constructor", "john", "1")).toBeNull();
  expect(canonicalLexicalId("G003056")).toBe("g3056");
  expect(canonicalLexicalId("g0")).toBeNull();
});
