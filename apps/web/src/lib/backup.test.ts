import "fake-indexeddb/auto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  makeBackup,
  mergeRecords,
  parseBackup,
  serializeBackup,
  importBackup,
} from "./backup";
import {
  allRecords,
  archiveRecord,
  readRecords,
  saveNote,
  type NoteRecord,
  type SavedPlan,
  type StudyRecord,
} from "./storage";
import { planDays } from "./plan-engine";
beforeAll(() => {
  vi.stubGlobal("window", new EventTarget());
});
const timestamp = "2026-12-06T20:00:00.000Z";
const note: NoteRecord = {
  id: "note:roundtrip",
  type: "note",
  book: "john",
  chapter: 1,
  verse: 1,
  text: "λόγος · בְּרֵאשִׁית · 😀\nA question, not an answer.\n<script>never execute</script>\n```scholion-backup-v1\nbm90LWEtYmFja3Vw\n```",
  modifiedAt: timestamp,
};
const spec = {
  version: 1 as const,
  name: "Three readings",
  ranges: [{ start: 0, end: 2 }],
  chaptersPerDay: 1,
  daysPerWeek: 7,
};
const plan: SavedPlan = {
  id: "plan:roundtrip",
  type: "plan",
  spec,
  days: planDays(spec),
  completed: [0],
  modifiedAt: timestamp,
};
const records: StudyRecord[] = [
  note,
  plan,
  {
    id: "highlight:john.1.1",
    type: "highlight",
    book: "john",
    chapter: 1,
    verse: 1,
    color: "gold",
    modifiedAt: timestamp,
  },
  {
    id: "bookmark:bsb:john.1",
    type: "bookmark",
    book: "john",
    chapter: 1,
    translation: "bsb",
    modifiedAt: timestamp,
  },
];
describe("private study backups", () => {
  it("round-trips all record types through JSON and human-readable Markdown", () => {
    const backup = makeBackup(records);
    for (const format of ["json", "markdown"] as const)
      expect(parseBackup(serializeBackup(backup, format))).toEqual(backup);
    expect(serializeBackup(backup, "markdown")).toContain(note.text);
  });
  it("rejects invalid references, unknown fields and corrupt schedules before importing", async () => {
    await importBackup(makeBackup(records));
    const before = await allRecords();
    for (const invalid of [
      { ...makeBackup(records), secret: "unexpected" },
      { ...makeBackup(records), records: [{ ...note, verse: 999 }] },
      {
        ...makeBackup(records),
        records: [
          {
            ...plan,
            days: [{ ...plan.days[0], chapters: [{ book: 66, chapter: 22 }] }],
          },
        ],
      },
    ]) {
      expect(() => parseBackup(JSON.stringify(invalid))).toThrow();
      await expect(importBackup(invalid as never)).rejects.toThrow();
    }
    expect(await allRecords()).toEqual(before);
  });
  it("preserves conflicting notes and merges progress without changing the current schedule", () => {
    const incoming = [
      { ...note, text: "An older different thought." },
      { ...plan, completed: [1] },
      { ...records[2], color: "blue" },
    ] as StudyRecord[];
    const merged = mergeRecords(records, incoming, () => "preserved-copy");
    expect(
      merged.records.filter((record) => record.type === "note"),
    ).toHaveLength(2);
    expect(merged.records.find((record) => record.id === note.id)).toEqual(
      note,
    );
    expect(
      (merged.records.find((record) => record.id === plan.id) as SavedPlan)
        .completed,
    ).toEqual([0, 1]);
    expect(
      merged.records.find((record) => record.id === records[2].id),
    ).toEqual(records[2]);
  });
  it("keeps a second edit instead of overwriting concurrent note changes, with reversible archiving", async () => {
    await saveNote(
      { ...note, text: "First edit", modifiedAt: "2026-12-06T20:01:00.000Z" },
      timestamp,
    );
    await saveNote(
      { ...note, text: "Second edit", modifiedAt: "2026-12-06T20:02:00.000Z" },
      timestamp,
    );
    const notes = await readRecords<NoteRecord>("note");
    expect(notes.some((note) => note.text === "First edit")).toBe(true);
    expect(notes.some((note) => note.text === "Second edit")).toBe(true);
    await archiveRecord(note.id, true);
    expect(
      (await readRecords<NoteRecord>("note")).some((row) => row.id === note.id),
    ).toBe(false);
    expect(
      (await allRecords()).some((row) => row.id === note.id && row.archived),
    ).toBe(true);
    await archiveRecord(note.id, false);
    expect(
      (await readRecords<NoteRecord>("note")).some((row) => row.id === note.id),
    ).toBe(true);
  });
});
