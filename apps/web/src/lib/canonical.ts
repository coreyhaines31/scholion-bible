import { editionBooks, isTranslation } from "./model";
const aliases: Record<string, string> = {
  jn: "john",
  ps: "psalms",
  psalm: "psalms",
  rev: "revelation",
  revalation: "revelation",
};
const compact = (value: string) => value.toLowerCase().replace(/[\s._-]/g, "");
export function canonicalBible(
  translation: string,
  slug?: string,
  chapter?: string,
) {
  const edition = translation.toLowerCase();
  if (!isTranslation(edition)) return null;
  if (slug === undefined)
    return { translation: edition, path: `/bible/${edition}` };
  const name = aliases[compact(slug)] ?? compact(slug),
    book = editionBooks(edition).find(
      (book) =>
        compact(book.slug) === name ||
        compact(book.code) === name ||
        (book.slug.endsWith("-greek") &&
          compact(book.slug.replace("-greek", "")) === name),
    );
  if (!book) return null;
  if (chapter === undefined)
    return {
      translation: edition,
      book,
      path: `/bible/${edition}/${book.slug}`,
    };
  if (
    !/^\d+$/.test(chapter) ||
    Number(chapter) < 1 ||
    !book.verseCounts[Number(chapter) - 1]
  )
    return null;
  return {
    translation: edition,
    book,
    chapter: Number(chapter),
    path: `/bible/${edition}/${book.slug}/${Number(chapter)}`,
  };
}
export function canonicalLexicalId(id: string) {
  const match = id.match(/^([gh])0*([1-9]\d{0,5})$/i);
  return match ? `${match[1].toLowerCase()}${Number(match[2])}` : null;
}
