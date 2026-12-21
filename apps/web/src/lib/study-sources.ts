import {
  books,
  verseAnchor,
  type Chapter,
  type CommentaryChapter,
  type CrossRef,
  type Translation,
} from "./model";

/**
 * Small in-memory caches over the same /data files the service worker
 * serves offline, so the Study overview, References and comparisons share
 * one request per chapter.
 */
const cache = new Map<string, Promise<unknown>>();
function load<T>(url: string, message: string): Promise<T> {
  if (!cache.has(url))
    cache.set(
      url,
      fetch(url)
        .then((response) => {
          if (!response.ok) throw new Error(message);
          return response.json() as Promise<T>;
        })
        .catch((error) => {
          cache.delete(url);
          throw error;
        }),
    );
  return cache.get(url) as Promise<T>;
}

export const studySourceError =
  "This study source couldn’t load. Try again when connected, or save the study tools for offline reading.";
export function loadCrossrefs(book: string, chapter: number) {
  return load<{ verses: Record<string, CrossRef[]> }>(
    `/data/crossrefs/${book}/${chapter}.json`,
    studySourceError,
  );
}
export function loadCommentary(book: string, chapter: number) {
  return load<CommentaryChapter>(
    `/data/commentary/${book}/${chapter}.json`,
    studySourceError,
  );
}
export function loadChapter(
  translation: Translation,
  book: string,
  chapter: number,
) {
  return load<Chapter>(
    `/data/translations/${translation}/${book}/${chapter}.json`,
    "This edition is not saved. Connect once or save it in Offline & settings.",
  );
}

/** The text of a cross-reference, up to three verses of its range. */
export async function crossrefText(row: CrossRef, translation: Translation) {
  const [book, chapter, verse, endBook, endChapter, endVerse] = row;
  const slug = books[book - 1].slug,
    data = await loadChapter(translation, slug, chapter);
  const last =
    endBook === book && endChapter === chapter ? endVerse : Number.MAX_VALUE;
  const rows = data.verses.filter(
    (item) => item.verse >= verse && item.verse <= last && item.text,
  );
  const shown = rows.slice(0, 3).map((item) => item.text);
  return (
    shown.join(" ") +
    (rows.length > 3 || (last === Number.MAX_VALUE && rows.length) ? " …" : "")
  );
}

export function verseIn(data: Chapter, anchor: string) {
  return data.verses.find((verse) => verseAnchor(verse) === anchor);
}
