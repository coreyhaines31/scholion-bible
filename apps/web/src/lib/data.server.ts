import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { cache } from "react";
import { gunzipSync } from "node:zlib";
import type {
  Chapter,
  LanguageChapter,
  LexiconGroup,
  CommentaryChapter,
  Art,
  Place,
  Basemap,
  CrossRef,
  Translation,
} from "./model";
import { findBook } from "./model";
import type { ChapterPlace } from "./place-names";

const root = resolve(process.cwd(), "server-data");
export const readPack = cache(async <T>(path: string): Promise<T> => {
  const chapter = path.match(/^(translations\/[^/]+\/[^/]+)\/(\d+)\.json$/);
  const packed = JSON.parse(
    gunzipSync(
      await readFile(
        resolve(root, chapter ? `${chapter[1]}.json.gz` : `${path}.gz`),
      ),
    ).toString("utf8"),
  );
  return (chapter ? packed[chapter[2]] : packed) as T;
});
export function validChapter(
  slug: string,
  chapter: number,
  translation: Translation = "bsb",
) {
  const book = findBook(slug, translation);
  return book &&
    Number.isInteger(chapter) &&
    chapter > 0 &&
    book.verseCounts[chapter - 1] > 0
    ? book
    : null;
}
export function getChapter(
  translation: Translation,
  slug: string,
  chapter: number,
) {
  if (!validChapter(slug, chapter, translation))
    throw new Error("Invalid chapter");
  return readPack<Chapter>(
    `translations/${translation}/${slug}/${chapter}.json`,
  );
}
export function getLanguage(slug: string, chapter: number) {
  return readPack<LanguageChapter>(`language/${slug}/${chapter}.json`);
}
export function getCrossrefs(slug: string, chapter: number) {
  return readPack<{ verses: Record<string, CrossRef[]> }>(
    `crossrefs/${slug}/${chapter}.json`,
  );
}
export function getCommentary(slug: string, chapter: number) {
  return readPack<CommentaryChapter>(`commentary/${slug}/${chapter}.json`);
}
export const getArt = () => readPack<Art[]>("art.json");
export const getMaps = () => readPack<Basemap[]>("maps.json");
export const getPlaces = cache(async () => [
  ...(await readPack<Place[]>("places/places.json")),
  ...(await readPack<Place[]>("places/places-osm.json")),
]);
export async function getChapterPlaces(slug: string, chapter: number) {
  const [places, index] = await Promise.all([
    getPlaces(),
    readPack<Record<string, string[]>>("places/by-chapter.json"),
  ]);
  const ids = new Set(index[`${slug}.${chapter}`] ?? []);
  return places.filter((place) => ids.has(place.id));
}
/** Only what the reader needs to underline place names in a chapter. */
export async function getChapterPlaceNames(
  slug: string,
  chapter: number,
): Promise<ChapterPlace[]> {
  return (await getChapterPlaces(slug, chapter)).map((place) => ({
    id: place.id,
    name: place.name,
    verses: [
      ...new Set(
        place.references
          .filter((ref) => ref.bookSlug === slug && ref.chapter === chapter)
          .map((ref) => ref.verse),
      ),
    ],
  }));
}
export const getLexicon = cache(async (language: "greek" | "hebrew") =>
  readPack<Record<string, LexiconGroup>>(`lexicon/${language}.json`),
);
