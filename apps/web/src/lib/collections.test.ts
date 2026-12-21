import "fake-indexeddb/auto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  importBackup,
  makeBackup,
  mergeRecords,
  parseBackup,
  serializeBackup,
} from "./backup";
import { addItem, itemHref, itemLabel, removeItem } from "./collections";
import {
  archiveRecord,
  createCollection,
  getRecord,
  updateCollection,
  type CollectionRecord,
} from "./storage";

beforeAll(() => {
  vi.stubGlobal("window", new EventTarget());
});
const timestamp = "2026-12-21T10:00:00.000Z";
const prayer: CollectionRecord = {
  id: "collection:prayer",
  type: "collection",
  name: "Sermon on prayer · προσευχή",
  items: [
    {
      id: "a",
      addedAt: timestamp,
      kind: "verse",
      book: "matthew",
      chapter: 6,
      verse: 9,
    },
    {
      id: "b",
      addedAt: timestamp,
      kind: "word",
      book: "matthew",
      chapter: 6,
      verse: 9,
      lexicalId: "G4336",
      word: "προσεύχεσθε",
    },
    {
      id: "c",
      addedAt: timestamp,
      kind: "note",
      book: "john",
      chapter: 1,
      verse: 1,
      noteId: "note:roundtrip",
    },
    {
      id: "d",
      addedAt: timestamp,
      kind: "trail",
      stops: [
        { book: "john", chapter: 1, verse: 1 },
        { book: "genesis", chapter: 1, verse: 1 },
      ],
    },
  ],
  modifiedAt: timestamp,
};

describe("study collections", () => {
  it("adds an item once and removes it by ID", () => {
    const verse = {
      kind: "verse" as const,
      book: "romans",
      chapter: 8,
      verse: 28,
    };
    const empty = { ...prayer, items: [] };
    const once = addItem(empty, verse, "x", new Date(timestamp));
    expect(addItem(once, verse, "y")).toBe(once);
    expect(once.items).toEqual([{ ...verse, id: "x", addedAt: timestamp }]);
    expect(removeItem(once, "x").items).toEqual([]);
  });

  it("labels and links every kind of item back to its source", () => {
    expect(prayer.items.map(itemLabel)).toEqual([
      "Matthew 6:9",
      "G4336 προσεύχεσθε · Matthew 6:9",
      "Note on John 1:1",
      "John 1:1 → Genesis 1:1",
    ]);
    expect(prayer.items.map((item) => itemHref(item))).toEqual([
      "/bible/bsb/matthew/6#v9",
      "/strongs/g4336",
      "/bible/bsb/john/1#notes-1",
      "/bible/bsb/john/1#v1",
    ]);
  });

  it("round-trips through JSON and Markdown backups", () => {
    const backup = makeBackup([prayer]);
    for (const format of ["json", "markdown"] as const)
      expect(parseBackup(serializeBackup(backup, format))).toEqual(backup);
    expect(serializeBackup(backup, "markdown")).toContain(
      "## Collection: Sermon on prayer",
    );
  });

  it("still imports a backup written before collections existed", () => {
    const old = JSON.stringify({
      format: "scholion-bible",
      version: 1,
      exportedAt: timestamp,
      records: [
        {
          id: "bookmark:bsb:john.1",
          type: "bookmark",
          book: "john",
          chapter: 1,
          translation: "bsb",
          modifiedAt: timestamp,
        },
      ],
    });
    expect(parseBackup(old).records).toHaveLength(1);
  });

  it("rejects collections with invalid items or fields", () => {
    for (const invalid of [
      { ...prayer, name: "   " },
      { ...prayer, owner: "someone" },
      { ...prayer, id: "note:prayer" },
      { ...prayer, items: [{ ...prayer.items[0], verse: 99 }] },
      { ...prayer, items: [{ ...prayer.items[1], lexicalId: "X1" }] },
      { ...prayer, items: [{ ...prayer.items[2], noteId: "plan:1" }] },
      { ...prayer, items: [prayer.items[0], prayer.items[0]] },
      {
        ...prayer,
        items: [
          {
            ...prayer.items[3],
            stops: [{ book: "jude", chapter: 2, verse: 1 }],
          },
        ],
      },
      { ...prayer, items: [{ ...prayer.items[0], kind: "chapter" }] },
    ])
      expect(() =>
        parseBackup(JSON.stringify({ ...makeBackup([]), records: [invalid] })),
      ).toThrow(/invalid/i);
  });

  it("combines items when the same collection is imported with differences", () => {
    const extra = {
      ...prayer,
      name: "Renamed elsewhere",
      items: [prayer.items[0], { ...prayer.items[0], id: "e", verse: 10 }],
      modifiedAt: "2026-12-22T10:00:00.000Z",
    };
    const { records, counts } = mergeRecords([prayer], [extra]);
    const merged = records[0] as CollectionRecord;
    expect(counts.merged).toBe(1);
    expect(merged.name).toBe(prayer.name);
    expect(merged.items.map((item) => item.id)).toEqual([
      "a",
      "b",
      "c",
      "d",
      "e",
    ]);
  });

  it("rejects a save when another tab archived the collection", async () => {
    const created = await createCollection("John");
    await archiveRecord(created.id, true);
    await expect(
      updateCollection(created.id, (current) =>
        addItem(current, prayer.items[0]),
      ),
    ).rejects.toThrow(/archived/);
    expect(await getRecord(created.id)).toMatchObject({
      archived: true,
      items: [],
    });
  });

  it("stores collections in IndexedDB and survives an import round trip", async () => {
    const created = await createCollection("  Romans study ");
    expect(created.name).toBe("Romans study");
    await Promise.all(
      [28, 29].map((verse) =>
        updateCollection(created.id, (current) =>
          addItem(current, {
            kind: "verse",
            book: "romans",
            chapter: 8,
            verse,
          }),
        ),
      ),
    );
    const stored = (await getRecord(created.id)) as CollectionRecord;
    expect(
      stored.items.map((item) => item.kind === "verse" && item.verse),
    ).toEqual([28, 29]);
    const backup = parseBackup(serializeBackup(makeBackup([stored]), "json"));
    const counts = await importBackup(backup);
    expect(counts.kept).toBe(1);
    expect(await getRecord(created.id)).toEqual(stored);
    await expect(
      updateCollection("collection:missing", (current) => current),
    ).rejects.toThrow(/no longer available/);
  });
});
