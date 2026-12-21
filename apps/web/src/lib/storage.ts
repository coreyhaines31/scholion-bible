import { openDB, type DBSchema } from "idb";
import type { PlanSpec, ReadingDay } from "./plan-engine";
import type { Translation } from "./model";
type EditionReference = { translation?: Translation; anchor?: string };
export type SavedPlan = {
  id: string;
  type: "plan";
  spec: PlanSpec;
  days: ReadingDay[];
  completed: number[];
  modifiedAt: string;
  slug?: string;
};
export type NoteRecord = EditionReference & {
  id: string;
  type: "note";
  book: string;
  chapter: number;
  verse: number;
  text: string;
  modifiedAt: string;
};
export type HighlightRecord = EditionReference & {
  id: string;
  type: "highlight";
  book: string;
  chapter: number;
  verse: number;
  color: "gold" | "rose" | "sage" | "blue";
  modifiedAt: string;
};
export type BookmarkRecord = {
  id: string;
  type: "bookmark";
  book: string;
  chapter: number;
  verse?: number;
  anchor?: string;
  translation: Translation;
  modifiedAt: string;
};
type PassageReference = { book: string; chapter: number; verse: number };
export type CollectionItem = { id: string; addedAt: string } & (
  | ({ kind: "verse" } & PassageReference & EditionReference)
  | ({ kind: "word"; lexicalId: string; word: string } & PassageReference)
  | ({ kind: "note"; noteId: string } & PassageReference & EditionReference)
  | { kind: "trail"; stops: PassageReference[] }
);
export type CollectionRecord = {
  id: string;
  type: "collection";
  name: string;
  items: CollectionItem[];
  modifiedAt: string;
};
export type StudyRecord = (
  SavedPlan | NoteRecord | HighlightRecord | BookmarkRecord | CollectionRecord
) & { archived?: boolean };
type StudyDatabase = DBSchema & {
  entries: { key: string; value: StudyRecord; indexes: { type: string } };
};
let channel: BroadcastChannel | undefined;
export function notifyDataChanged() {
  window.dispatchEvent(new Event("scholion-data"));
  channel?.postMessage("changed");
}
let pending: ReturnType<typeof openDatabase> | undefined;
function openDatabase() {
  if (
    typeof window !== "undefined" &&
    typeof BroadcastChannel !== "undefined" &&
    !channel &&
    typeof document !== "undefined"
  ) {
    channel = new BroadcastChannel(
      process.env.NEXT_PUBLIC_QA_STORAGE === "1"
        ? "scholion-qa-study"
        : "scholion-study",
    );
    channel.onmessage = () => window.dispatchEvent(new Event("scholion-data"));
  }
  return openDB<StudyDatabase>(
    process.env.NEXT_PUBLIC_QA_STORAGE === "1"
      ? "scholion-review-qa-v1"
      : "scholion-study-v1",
    1,
    {
      upgrade(db) {
        const entries = db.createObjectStore("entries", { keyPath: "id" });
        entries.createIndex("type", "type");
      },
    },
  );
}
export function database() {
  pending ??= openDatabase().catch((error) => {
    pending = undefined;
    throw error;
  });
  return pending;
}
export async function readRecords<T extends StudyRecord>(
  type: T["type"] | "all",
  includeArchived = false,
) {
  const db = await database();
  const records =
    type === "all"
      ? await db.getAll("entries")
      : await db.getAllFromIndex("entries", "type", type);
  return records.filter((record) => includeArchived || !record.archived) as T[];
}
export async function getRecord(id: string) {
  return (await database()).get("entries", id);
}
export async function putRecord(record: StudyRecord) {
  const db = await database();
  await db.put("entries", record);
  notifyDataChanged();
}
export async function deleteRecord(id: string) {
  const db = await database();
  await db.delete("entries", id);
  notifyDataChanged();
}
export async function insertRecordIfMissing(record: StudyRecord) {
  const db = await database(),
    tx = db.transaction("entries", "readwrite");
  const existing = await tx.store.get(record.id);
  if (!existing) await tx.store.add(record);
  await tx.done;
  notifyDataChanged();
  return existing ?? record;
}
export async function updateSavedPlan(
  id: string,
  update: (plan: SavedPlan) => SavedPlan,
) {
  const db = await database(),
    tx = db.transaction("entries", "readwrite");
  const current = await tx.store.get(id);
  if (!current || current.type !== "plan")
    throw new Error("This reading plan is no longer available.");
  await tx.store.put(update(current));
  await tx.done;
  notifyDataChanged();
}
export const MAX_COLLECTION_ITEMS = 500;
export async function updateCollection(
  id: string,
  update: (collection: CollectionRecord) => CollectionRecord,
) {
  const db = await database(),
    tx = db.transaction("entries", "readwrite");
  const current = await tx.store.get(id);
  if (!current || current.type !== "collection")
    throw new Error("This collection is no longer available.");
  if (current.archived)
    throw new Error(
      "This collection is archived. Restore it in the library first.",
    );
  const next = update(current);
  if (next.items.length > MAX_COLLECTION_ITEMS)
    throw new Error(`A collection holds up to ${MAX_COLLECTION_ITEMS} items.`);
  await tx.store.put({ ...next, modifiedAt: new Date().toISOString() });
  await tx.done;
  notifyDataChanged();
}
export async function createCollection(name: string) {
  const record: CollectionRecord = {
    id: `collection:${crypto.randomUUID()}`,
    type: "collection",
    name: name.trim().slice(0, 80),
    items: [],
    modifiedAt: new Date().toISOString(),
  };
  if (!record.name) throw new Error("Name the collection first.");
  await putRecord(record);
  return record;
}
export async function saveNote(note: NoteRecord, expectedModifiedAt?: string) {
  const db = await database(),
    tx = db.transaction("entries", "readwrite");
  const current = await tx.store.get(note.id);
  const saved =
    current &&
    current.modifiedAt !== expectedModifiedAt &&
    current.type === "note" &&
    current.text !== note.text
      ? { ...note, id: `note:copy-${crypto.randomUUID()}` }
      : note;
  await tx.store.put(saved);
  await tx.done;
  notifyDataChanged();
  return saved;
}
export async function allRecords() {
  return (await database()).getAll("entries");
}
export async function archiveRecord(id: string, archived: boolean) {
  const db = await database(),
    tx = db.transaction("entries", "readwrite");
  const record = await tx.store.get(id);
  if (record)
    await tx.store.put({
      ...record,
      archived,
      modifiedAt: new Date().toISOString(),
    });
  await tx.done;
  notifyDataChanged();
}
