import { z } from "zod";
import { books } from "./model";
import { getCore } from "./core";

export const attachmentSchema = z.strictObject({
  day: z.number().int().min(0).max(1188),
  kind: z.enum(["commentary", "map", "art"]),
  id: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[a-zA-Z0-9_.:-]+$/),
});
export const planSchema = z.strictObject({
  version: z.literal(1),
  name: z.string().trim().min(1).max(80),
  ranges: z
    .array(
      z
        .strictObject({
          start: z.number().int().min(0).max(1188),
          end: z.number().int().min(0).max(1188),
        })
        .refine(
          (range) => range.start <= range.end,
          "Range ends before it starts",
        ),
    )
    .min(1)
    .max(66),
  chaptersPerDay: z.number().int().min(1).max(10),
  targetDays: z.number().int().min(1).max(1189).optional(),
  daysPerWeek: z.number().int().min(1).max(7),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine(validDate, "Use a valid calendar date")
    .optional(),
  attachments: z.array(attachmentSchema).max(128).optional(),
});
export type PlanSpec = z.infer<typeof planSchema>;
export type ReadingDay = {
  index: number;
  chapters: { book: number; chapter: number }[];
  date: string | null;
  attachments: z.infer<typeof attachmentSchema>[];
};
export type PublicPlan = {
  slug: string;
  name: string;
  description: string;
  category: string;
  spec: PlanSpec;
  reviewStatus: string;
};
const positions = books.flatMap((book) =>
  Array.from({ length: book.chapters }, (_, index) => ({
    book: book.order,
    chapter: index + 1,
  })),
);
const weekdays: Record<number, number[]> = {
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
};
export function localDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function validDate(value: string) {
  const date = new Date(`${value}T12:00:00Z`);
  return (
    Number.isFinite(date.getTime()) &&
    date.getUTCFullYear() >= 1 &&
    date.getUTCFullYear() <= 9999 &&
    date.toISOString().slice(0, 10) === value
  );
}
export function chapterIndex(book: number, chapter: number) {
  const index = positions.findIndex(
    (position) => position.book === book && position.chapter === chapter,
  );
  if (index < 0) throw new Error("Invalid chapter");
  return index;
}
export function validatePlan(value: unknown) {
  const plan = planSchema.parse(value),
    chapters = [
      ...new Set(
        plan.ranges.flatMap((range) =>
          Array.from(
            { length: range.end - range.start + 1 },
            (_, i) => range.start + i,
          ),
        ),
      ),
    ];
  if (plan.targetDays && plan.targetDays > chapters.length)
    throw new Error("Use at least one chapter per reading day");
  const count =
    plan.targetDays ?? Math.ceil(chapters.length / plan.chaptersPerDay);
  if (plan.attachments?.some((attachment) => attachment.day >= count))
    throw new Error("An attachment points outside the plan");
  return { plan, chapters, count };
}
function assignDates(
  days: ReadingDay[],
  indices: number[],
  start: string,
  pace: number,
) {
  if (!validDate(start)) throw new Error("Use a valid calendar date");
  const cursor = new Date(`${start}T12:00:00Z`);
  function advance() {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (cursor.getUTCFullYear() > 9999)
      throw new Error("The reading schedule exceeds the supported calendar");
  }
  for (const [position, index] of indices.entries()) {
    while (!weekdays[pace].includes((cursor.getUTCDay() + 6) % 7)) advance();
    days[index].date = cursor.toISOString().slice(0, 10);
    if (position < indices.length - 1) advance();
  }
  return days;
}
export function planDays(value: unknown): ReadingDay[] {
  const { plan, chapters, count } = validatePlan(value);
  const days = Array.from({ length: count }, (_, index) => ({
    index,
    chapters: (plan.targetDays
      ? chapters.slice(
          Math.floor((index * chapters.length) / count),
          Math.floor(((index + 1) * chapters.length) / count),
        )
      : chapters.slice(
          index * plan.chaptersPerDay,
          (index + 1) * plan.chaptersPerDay,
        )
    ).map((chapter) => positions[chapter]),
    date: null as string | null,
    attachments: (plan.attachments ?? []).filter(
      (attachment) => attachment.day === index,
    ),
  }));
  return plan.startDate
    ? assignDates(
        days,
        days.map((day) => day.index),
        plan.startDate,
        plan.daysPerWeek,
      )
    : days;
}
export function catchUpDays(spec: PlanSpec, completed: number[], date: string) {
  const days = planDays(spec);
  if (
    completed.some(
      (index) => !Number.isInteger(index) || index < 0 || index >= days.length,
    )
  )
    throw new Error("Invalid reading progress");
  return assignDates(
    days,
    days
      .filter((day) => !completed.includes(day.index))
      .map((day) => day.index),
    date,
    spec.daysPerWeek,
  );
}
export function encodePlan(value: unknown) {
  const { plan } = validatePlan(value);
  const bytes = new TextEncoder().encode(JSON.stringify(plan));
  const encoded = `sch1.${btoa(
    Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "")}`;
  if (encoded.length > 16000)
    throw new Error("This plan is too large for a portable link");
  return encoded;
}
export function decodePlan(value: string) {
  if (value.length > 16000 || !/^sch1\.[A-Za-z0-9_-]+$/.test(value))
    throw new Error("Invalid portable plan link");
  try {
    const bytes = Uint8Array.from(
      atob(value.slice(5).replaceAll("-", "+").replaceAll("_", "/")),
      (char) => char.charCodeAt(0),
    );
    return validatePlan(
      JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)),
    ).plan;
  } catch {
    throw new Error("This plan link is invalid or uses unsupported fields");
  }
}
export async function generatePlan(spec: PlanSpec) {
  validatePlan(spec);
  const core = await getCore();
  return core
    ? (JSON.parse(core.plan_days(JSON.stringify(spec))) as ReadingDay[])
    : planDays(spec);
}
export async function sharePlan(spec: PlanSpec) {
  validatePlan(spec);
  const core = await getCore();
  const encoded = core
    ? core.plan_share(JSON.stringify(spec))
    : encodePlan(spec);
  if (encoded.length > 16000)
    throw new Error("This plan is too large for a portable link");
  return encoded;
}
export async function importPlan(encoded: string) {
  const core = await getCore();
  return core
    ? validatePlan(JSON.parse(core.plan_import(encoded))).plan
    : decodePlan(encoded);
}
export async function catchUpPlan(
  spec: PlanSpec,
  completed: number[],
  date: string,
) {
  const core = await getCore();
  return core
    ? (JSON.parse(
        core.plan_catch_up(
          JSON.stringify(spec),
          JSON.stringify(completed),
          date,
        ),
      ) as ReadingDay[])
    : catchUpDays(spec, completed, date);
}
