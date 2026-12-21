import {
  chapterHref,
  findBook,
  referenceTranslation,
  type Translation,
} from "./model";
import type { CollectionItem, CollectionRecord } from "./storage";

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;
export type NewCollectionItem = DistributiveOmit<
  CollectionItem,
  "id" | "addedAt"
>;

/** Two items with the same key are the same thing saved twice. */
export function itemKey(item: NewCollectionItem) {
  switch (item.kind) {
    case "verse":
      return `verse:${item.translation ?? ""}:${item.book}.${item.chapter}.${item.anchor ?? item.verse}`;
    case "word":
      return `word:${item.lexicalId}:${item.book}.${item.chapter}.${item.verse}`;
    case "note":
      return `note:${item.noteId}`;
    case "trail":
      return `trail:${item.stops.map((stop) => `${stop.book}.${stop.chapter}.${stop.verse}`).join(">")}`;
  }
}

export function hasItem(collection: CollectionRecord, item: NewCollectionItem) {
  const key = itemKey(item);
  return collection.items.some((existing) => itemKey(existing) === key);
}

export function addItem(
  collection: CollectionRecord,
  item: NewCollectionItem,
  id: string = crypto.randomUUID(),
  now = new Date(),
): CollectionRecord {
  if (hasItem(collection, item)) return collection;
  return {
    ...collection,
    items: [
      ...collection.items,
      { ...item, id, addedAt: now.toISOString() } as CollectionItem,
    ],
  };
}

export function removeItem(collection: CollectionRecord, id: string) {
  return {
    ...collection,
    items: collection.items.filter((item) => item.id !== id),
  };
}

const passage = (book: string, chapter: number, verse: number | string) =>
  `${findBook(book)?.name ?? book} ${chapter}:${verse}`;

export function itemLabel(item: NewCollectionItem) {
  switch (item.kind) {
    case "verse":
      return `${passage(item.book, item.chapter, item.anchor ?? item.verse)}${item.translation ? ` · ${item.translation.toUpperCase()}` : ""}`;
    case "word":
      // Leading with the Strong's number keeps mixed Hebrew labels left to right.
      return `${item.lexicalId} ${item.word} · ${passage(item.book, item.chapter, item.verse)}`;
    case "note":
      return `Note on ${passage(item.book, item.chapter, item.anchor ?? item.verse)}${item.translation ? ` · ${item.translation.toUpperCase()}` : ""}`;
    case "trail":
      return item.stops
        .map((stop) => passage(stop.book, stop.chapter, stop.verse))
        .join(" → ");
  }
}

export function itemHref(
  item: NewCollectionItem,
  preferred: Translation = "bsb",
) {
  switch (item.kind) {
    case "verse":
      return chapterHref(
        item.book,
        item.chapter,
        item.translation ?? preferred,
        item.anchor ?? item.verse,
      );
    case "word":
      return `/strongs/${item.lexicalId.toLowerCase()}`;
    case "note":
      return `${chapterHref(item.book, item.chapter, item.translation ?? referenceTranslation(preferred, item.book, item.chapter))}#notes-${item.anchor ?? item.verse}`;
    case "trail":
      return chapterHref(
        item.stops[0].book,
        item.stops[0].chapter,
        preferred,
        item.stops[0].verse,
      );
  }
}
