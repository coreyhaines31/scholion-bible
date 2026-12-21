import canon from "../../../../data/packs/canon.json";
import editionCatalog from "../../../../data/packs/editions.json";
import definitions from "../../../../data/packs/edition-books.json";

export const books = canon;
export type Translation = keyof typeof editionCatalog;
export type Book = (typeof books)[number] & {
  anchors?: Record<string, string[]>;
};
export type Edition = {
  id: string;
  title: string;
  abbreviation: string;
  books: Book[];
  referenceSystem: "kjv" | "source";
  license: string;
  sourceId: string;
  sourceHome?: string;
  version?: string;
  draft: boolean;
  mappingNotes: string[];
  chapterCount: number;
  verseCount: number;
};
export const editions = editionCatalog as Record<Translation, Edition>;
export const translationIds = [
  "bsb",
  "web",
  "kjv",
  ...Object.keys(editions)
    .filter((id) => !["bsb", "web", "kjv"].includes(id))
    .sort((a, b) =>
      editions[a as Translation].title.localeCompare(
        editions[b as Translation].title,
      ),
    ),
] as Translation[];
export const translations = Object.fromEntries(
  translationIds.map((id) => [id, editions[id].title]),
) as Record<Translation, string>;
export const allBooks: Book[] = definitions;
export const editionBooks = (translation: Translation = "bsb") =>
  editions[translation].books;
export const chapterNumbers = (book: Book) =>
  book.verseCounts.flatMap((count, index) => (count > 0 ? [index + 1] : []));
export function studyAvailable(translation: Translation, slug: string) {
  return (
    editions[translation].referenceSystem === "kjv" &&
    books.some((book) => book.slug === slug)
  );
}
export const annotationScope = (translation: Translation, slug: string) =>
  studyAvailable(translation, slug) ? undefined : translation;
export const annotationKey = (
  book: string,
  chapter: number,
  verse: number,
  translation?: Translation,
  anchor?: string,
) =>
  `${translation ? `${translation}:` : ""}${book}.${chapter}.${anchor ?? verse}`;
export function translationPassage(
  translation: Translation,
  slug: string,
  chapter: number,
) {
  const available = editionBooks(translation);
  const matched =
    available.find((b) => b.slug === slug) ??
    available.find((b) => b.slug === `${slug}-greek`);
  const book = matched ?? available[0];
  return {
    book: book.slug,
    chapter:
      matched && book.verseCounts[chapter - 1]
        ? chapter
        : chapterNumbers(book)[0],
  };
}
export const verseAnchor = (verse: Verse) =>
  verse.anchor ?? String(verse.verse);
export const verseLabel = (verse: Verse) => verseAnchor(verse);
export type Verse = {
  verse: number;
  anchor?: string;
  label?: string;
  verseEnd?: number;
  headings?: string[];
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
  modernName?: string;
  types?: string[];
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
export function findBook(slug: string, translation?: Translation) {
  return (translation ? editionBooks(translation) : allBooks).find(
    (book) => book.slug === slug,
  );
}
export function chapterHref(
  book: string,
  chapter = 1,
  translation: Translation = "bsb",
  verse?: number | string,
) {
  return `/bible/${translation}/${book}/${chapter}${verse ? `#v${verse}` : ""}`;
}
export function referenceHref(ref: string, translation: Translation = "bsb") {
  const [book, chapter, verse] = ref.split(".");
  return chapterHref(
    book,
    Number(chapter),
    referenceTranslation(translation, book, Number(chapter)),
    Number(verse),
  );
}
export function referenceTranslation(
  preferred: Translation,
  book: string,
  chapter: number,
): Translation {
  return editionBooks(preferred).some(
    (item) => item.slug === book && item.verseCounts[chapter - 1] > 0,
  )
    ? preferred
    : "bsb";
}
export function referenceLabel(ref: string) {
  const [slug, chapter, verse] = ref.split(".");
  return `${findBook(slug)?.name ?? slug} ${chapter}${verse ? `:${verse}` : ""}`;
}
export function neighborChapter(
  book: Book,
  chapter: number,
  direction: -1 | 1,
  translation: Translation = "bsb",
) {
  const chapters = chapterNumbers(book),
    index = chapters.indexOf(chapter);
  if (chapters[index + direction])
    return { book: book.slug, chapter: chapters[index + direction] };
  const available = editionBooks(translation);
  const adjacent =
    available[
      available.findIndex((item) => item.slug === book.slug) + direction
    ];
  return adjacent
    ? {
        book: adjacent.slug,
        chapter: chapterNumbers(adjacent).at(direction === 1 ? 0 : -1)!,
      }
    : null;
}
