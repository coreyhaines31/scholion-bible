import { z } from "zod";
import {
  allBooks,
  translations,
  findBook,
  isTranslation,
  annotationKey,
  type Translation,
} from "./model";
import { planSchema, planDays } from "./plan-engine";
import {
  allRecords,
  database,
  notifyDataChanged,
  type StudyRecord,
} from "./storage";

export const MAX_BACKUP_BYTES = 25 * 1024 * 1024;
const id = z
    .string()
    .min(3)
    .max(160)
    .regex(/^[a-zA-Z0-9:._-]+$/),
  modifiedAt = z.iso.datetime();
const reference = {
  book: z
    .string()
    .refine(
      (slug) => allBooks.some((book) => book.slug === slug),
      "Unknown Bible book",
    ),
  chapter: z.number().int().positive(),
  verse: z.number().int().positive(),
};
const translation = z.custom<Translation>(
  (value) => typeof value === "string" && isTranslation(value),
  "Unknown translation",
);
const sourceReference = {
  translation: translation.optional(),
  anchor: z
    .string()
    .regex(/^\d+[a-z]*(?:-\d+[a-z]*)?$/)
    .max(20)
    .optional(),
};
const attachment = z.strictObject({
  day: z.number().int().nonnegative(),
  kind: z.enum(["commentary", "map", "art"]),
  id: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[a-zA-Z0-9_.:-]+$/),
});
const readingDay = z.strictObject({
  index: z.number().int().nonnegative(),
  chapters: z
    .array(
      z.strictObject({
        book: z.number().int().min(1).max(66),
        chapter: z.number().int().positive(),
      }),
    )
    .min(1)
    .max(1189),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      const date = new Date(`${value}T12:00:00Z`);
      return (
        Number.isFinite(date.getTime()) &&
        date.toISOString().slice(0, 10) === value &&
        date.getUTCFullYear() >= 1
      );
    })
    .nullable(),
  attachments: z.array(attachment).max(128),
});
const archived = z.boolean().optional();
const note = z.strictObject({
  id,
  type: z.literal("note"),
  ...reference,
  ...sourceReference,
  text: z.string().min(1).max(100000),
  modifiedAt,
  archived,
});
const highlight = z.strictObject({
  id,
  type: z.literal("highlight"),
  ...reference,
  ...sourceReference,
  color: z.enum(["gold", "rose", "sage", "blue"]),
  modifiedAt,
  archived,
});
const bookmark = z.strictObject({
  id,
  type: z.literal("bookmark"),
  book: reference.book,
  chapter: reference.chapter,
  verse: reference.verse.optional(),
  translation,
  anchor: sourceReference.anchor,
  modifiedAt,
  archived,
});
const plan = z.strictObject({
  id,
  type: z.literal("plan"),
  spec: planSchema,
  days: z.array(readingDay).min(1).max(1189),
  completed: z.array(z.number().int().nonnegative()).max(1189),
  modifiedAt,
  archived,
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(100)
    .optional(),
});
export const recordSchema = z
  .discriminatedUnion("type", [note, highlight, bookmark, plan])
  .superRefine((record, context) => {
    function invalid(message: string) {
      context.addIssue({ code: "custom", message });
    }
    if (!record.id.startsWith(`${record.type}:`))
      invalid("Record ID and type disagree");
    if (record.type === "plan") {
      try {
        const expected = planDays(record.spec);
        if (
          expected.length !== record.days.length ||
          record.days.some(
            (day, i) =>
              day.index !== i ||
              JSON.stringify(day.chapters) !==
                JSON.stringify(expected[i].chapters) ||
              JSON.stringify(day.attachments) !==
                JSON.stringify(expected[i].attachments),
          ) ||
          record.completed.some((index) => index >= expected.length) ||
          new Set(record.completed).size !== record.completed.length
        )
          invalid("Plan schedule or progress does not match its definition");
      } catch {
        invalid("Invalid reading plan definition");
      }
    } else {
      const book = findBook(record.book, record.translation ?? "bsb"),
        max = book?.verseCounts[record.chapter - 1];
      if (!max || (record.verse !== undefined && record.verse > max))
        invalid("Annotation reference is outside the Bible");
      if (
        record.anchor &&
        (!record.verse ||
          Number.parseInt(record.anchor, 10) !== record.verse ||
          (!record.translation && record.anchor !== String(record.verse)))
      )
        invalid("Verse anchor does not match its edition reference");
      if (
        record.anchor &&
        (book?.anchors?.[String(record.chapter)]
          ? !book.anchors[String(record.chapter)].includes(record.anchor)
          : record.anchor !== String(record.verse))
      )
        invalid("Unknown source verse anchor");
      if (
        record.type === "highlight" &&
        record.id !==
          `highlight:${annotationKey(record.book, record.chapter, record.verse, record.translation, record.anchor)}`
      )
        invalid("Highlight ID does not match the passage");
      if (
        record.type === "bookmark" &&
        record.id !==
          `bookmark:${record.translation}:${record.book}.${record.chapter}${record.verse ? `.${record.anchor ?? record.verse}` : ""}`
      )
        invalid("Bookmark ID does not match the passage");
    }
  });
export const backupSchema = z
  .strictObject({
    format: z.literal("scholion-bible"),
    version: z.literal(1),
    exportedAt: modifiedAt,
    records: z.array(recordSchema).max(20000),
  })
  .refine(
    (backup) =>
      new Set(backup.records.map((record) => record.id)).size ===
      backup.records.length,
    "Backup contains duplicate IDs",
  );
export type Backup = z.infer<typeof backupSchema>;
export function makeBackup(records: StudyRecord[]): Backup {
  return backupSchema.parse({
    format: "scholion-bible",
    version: 1,
    exportedAt: new Date().toISOString(),
    records,
  });
}
function encode(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
function decode(value: string) {
  return new TextDecoder("utf-8", { fatal: true }).decode(
    Uint8Array.from(atob(value), (character) => character.charCodeAt(0)),
  );
}
function bounded(text: string) {
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES)
    throw new Error("The backup exceeds the 25 MB file limit.");
  return text;
}
export function serializeBackup(backup: Backup, format: "json" | "markdown") {
  const json = JSON.stringify(backupSchema.parse(backup), null, 2);
  if (format === "json") return bounded(json);
  const lines = [
    "# Scholion Bible · Your study",
    "",
    `Exported ${backup.exportedAt}`,
    "",
    "Notes, highlights, bookmarks and reading progress. The restore block at the end keeps this Markdown file importable.",
    "",
  ];
  for (const record of backup.records) {
    if (record.type === "plan") {
      lines.push(
        `## ${record.spec.name}`,
        "",
        `${record.completed.length} of ${record.days.length} readings complete.`,
        "",
      );
    } else {
      const book = findBook(record.book, record.translation ?? "bsb")!;
      lines.push(
        `## ${book.name} ${record.chapter}${record.verse ? `:${record.anchor ?? record.verse}` : ""}${record.translation ? ` · ${translations[record.translation]}` : ""}`,
        "",
        record.type === "note"
          ? record.text
          : record.type === "highlight"
            ? `Highlight: ${record.color}`
            : `Bookmark · ${translations[record.translation]}`,
        "",
      );
    }
  }
  lines.push(
    "## Complete restore block",
    "",
    "```scholion-backup-v1",
    encode(JSON.stringify(backup)),
    "```",
    "",
  );
  return bounded(lines.join("\n"));
}
export function parseBackup(text: string): Backup {
  bounded(text);
  let value: unknown;
  try {
    if (text.trimStart().startsWith("{")) value = JSON.parse(text);
    else {
      const blocks = [
        ...text.matchAll(
          /^```scholion-backup-v1\r?\n([A-Za-z0-9+/=]+)\r?\n```/gm,
        ),
      ];
      if (!blocks.length) throw new Error("Missing restore block");
      value = JSON.parse(decode(blocks.at(-1)![1]));
    }
  } catch {
    throw new Error(
      "Choose a Scholion JSON backup or a Markdown backup with its complete restore block.",
    );
  }
  const result = backupSchema.safeParse(value);
  if (!result.success)
    throw new Error(
      `The backup is invalid: ${result.error.issues[0]?.message ?? "unsupported format"}. Nothing has been imported.`,
    );
  return result.data;
}
function equivalent(left: unknown, right: unknown) {
  const stable = (value: unknown) =>
    JSON.stringify(value, (_key, item) =>
      item && typeof item === "object" && !Array.isArray(item)
        ? Object.fromEntries(
            Object.entries(item).sort(([a], [b]) => a.localeCompare(b)),
          )
        : item,
    );
  return stable(left) === stable(right);
}
export function mergeRecords(
  existing: StudyRecord[],
  incoming: StudyRecord[],
  newId: () => string = () => crypto.randomUUID(),
) {
  const records = new Map(existing.map((record) => [record.id, record])),
    counts = { added: 0, merged: 0, kept: 0, copies: 0 };
  for (const record of incoming) {
    const current = records.get(record.id);
    if (!current) {
      records.set(record.id, record);
      counts.added++;
      continue;
    }
    if (equivalent(current, record)) {
      counts.kept++;
      continue;
    }
    if (
      current.type === "plan" &&
      record.type === "plan" &&
      equivalent(current.spec, record.spec)
    ) {
      records.set(record.id, {
        ...current,
        completed: [
          ...new Set([...current.completed, ...record.completed]),
        ].sort((a, b) => a - b),
        modifiedAt:
          current.modifiedAt > record.modifiedAt
            ? current.modifiedAt
            : record.modifiedAt,
      });
      counts.merged++;
    } else if (
      current.type === "note" &&
      record.type === "note" &&
      current.text === record.text &&
      current.book === record.book &&
      current.chapter === record.chapter &&
      current.verse === record.verse
    ) {
      counts.kept++;
    } else if (record.type === "note" || record.type === "plan") {
      const copy = { ...record, id: `${record.type}:import-${newId()}` };
      records.set(copy.id, copy);
      counts.copies++;
    } else {
      counts.kept++;
    }
  }
  return { records: [...records.values()], counts };
}
export async function importBackup(backup: Backup) {
  const checked = backupSchema.parse(backup),
    db = await database(),
    tx = db.transaction("entries", "readwrite");
  const existing = await tx.store.getAll(),
    merged = mergeRecords(existing, checked.records as StudyRecord[]);
  for (const record of merged.records) await tx.store.put(record);
  await tx.done;
  notifyDataChanged();
  return merged.counts;
}
export async function exportBackup(format: "json" | "markdown") {
  return serializeBackup(makeBackup(await allRecords()), format);
}
