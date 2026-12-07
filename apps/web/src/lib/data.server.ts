import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { cache } from "react";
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

const root = resolve(process.cwd(), "../../data/packs");
export const readPack = cache(
  async <T>(path: string): Promise<T> =>
    JSON.parse(await readFile(resolve(root, path), "utf8")) as T,
);
export function validChapter(slug: string, chapter: number) {
  const book = findBook(slug);
  return book &&
    Number.isInteger(chapter) &&
    chapter > 0 &&
    chapter <= book.chapters
    ? book
    : null;
}
export function getChapter(
  translation: Translation,
  slug: string,
  chapter: number,
) {
  if (!validChapter(slug, chapter)) throw new Error("Invalid chapter");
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
export const getLexicon = cache(async (language: "greek" | "hebrew") =>
  readPack<Record<string, LexiconGroup>>(`lexicon/${language}.json`),
);
