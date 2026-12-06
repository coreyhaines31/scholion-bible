import canon from "../../../../data/packs/canon.json";

export const books = canon;
export const translations = {
  bsb: "Berean Standard Bible",
  web: "World English Bible",
  kjv: "King James Version",
} as const;
export type Translation = keyof typeof translations;
export type Book = (typeof books)[number];
export type Verse = {
  verse: number;
  text: string;
  sourceReference?: string;
  footnotes?: string[];
  containsWordsOfJesus?: boolean;
};
export type Chapter = {
  book: string;
  chapter: number;
  translation: string;
  verses: Verse[];
};
export type PackedToken = [
  number,
  number,
  string,
  string,
  string,
  string[],
  string,
  number | null,
  number | null,
  string[],
  string[],
  string | null,
  string,
  string | null,
];
export type LanguageChapter = {
  book: string;
  chapter: number;
  verses: { verse: number; tokens: PackedToken[] }[];
};
export type LexiconEntry = {
  id: string;
  strong: string;
  eStrong: string;
  lemma: string;
  transliteration: string;
  partOfSpeech: string;
  gloss: string;
  definition: string;
  relationship: string;
};
export type LexiconGroup = {
  id: string;
  entries: LexiconEntry[];
  references: string[];
  occurrences: number;
  verseCount: number;
};
export type CrossRef = [number, number, number, number, number, number, number];
export type CommentarySection = {
  id: string;
  startVerse: number;
  endVerse: number;
  title: string;
  headings: string[];
  paragraphs: string[];
};
export type CommentaryChapter = {
  sections: CommentarySection[];
  introduction: string[];
};
export type Art = {
  id: string;
  title: string;
  artist: string;
  date: string;
  image: string;
  width: number;
  height: number;
  sourceUrl: string;
  credit: string;
  license: string;
  licenseUrl: string;
  interpretation: string;
  passages: {
    book: string;
    bookSlug: string;
    chapter: number;
    startVerse: number;
    endVerse: number;
    relation: string;
  }[];
};
export type Place = {
  id: string;
  name: string;
  slug: string;
  latitude: number | null;
  longitude: number | null;
  confidence: { label: string };
  sourceUrl: string;
  osmDerivedFields?: string[];
  references: { bookSlug: string; chapter: number; verse: number }[];
};
export type Basemap = {
  id: string;
  title: string;
  file: string;
  width: number;
  height: number;
  bounds: { west: number; east: number; north: number; south: number };
  credit: string;
  sourceUrl: string;
  license: string;
};

export function isTranslation(value: string): value is Translation {
  return Object.hasOwn(translations, value);
}
export function findBook(slug: string) {
  return books.find((book) => book.slug === slug);
}
export function chapterHref(
  book: string,
  chapter = 1,
  translation: Translation = "bsb",
  verse?: number,
) {
  return `/bible/${translation}/${book}/${chapter}${verse ? `#v${verse}` : ""}`;
}
export function referenceHref(ref: string, translation: Translation = "bsb") {
  const [book, chapter, verse] = ref.split(".");
  return chapterHref(book, Number(chapter), translation, Number(verse));
}
export function referenceLabel(ref: string) {
  const [slug, chapter, verse] = ref.split(".");
  return `${findBook(slug)?.name ?? slug} ${chapter}${verse ? `:${verse}` : ""}`;
}
export function neighborChapter(
  book: Book,
  chapter: number,
  direction: -1 | 1,
) {
  if (chapter + direction > 0 && chapter + direction <= book.chapters)
    return { book: book.slug, chapter: chapter + direction };
  const adjacent = books[book.order - 1 + direction];
  return adjacent
    ? { book: adjacent.slug, chapter: direction === 1 ? 1 : adjacent.chapters }
    : null;
}
