import { z } from "zod";
import { findBook, isTranslation, type Translation } from "./model";

export const positionKey = "scholion.position.v1";
const positionSchema = z
  .strictObject({
    book: z.string().regex(/^[a-z0-9-]+$/),
    chapter: z.number().int().positive(),
    anchor: z
      .string()
      .regex(/^\d+[a-z]*(?:-\d+[a-z]*)?$/)
      .max(20)
      .optional(),
    translation: z.custom<Translation>(
      (value) => typeof value === "string" && isTranslation(value),
    ),
    at: z.iso.datetime(),
    dismissed: z.boolean().optional(),
  })
  .refine((position) => {
    const book = findBook(position.book, position.translation);
    return !!book?.verseCounts[position.chapter - 1];
  }, "Passage is not in this edition");
export type ReadingPosition = z.infer<typeof positionSchema>;

export function parsePosition(raw: string | null): ReadingPosition | null {
  if (!raw || raw.length > 1024) return null;
  try {
    const result = positionSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

type Store = Pick<Storage, "getItem" | "setItem">;
const browserStore = (): Store | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

export function readPosition(store = browserStore()) {
  try {
    return parsePosition(store?.getItem(positionKey) ?? null);
  } catch {
    return null;
  }
}

/** Saving a new place always clears an earlier dismissal. */
export function writePosition(
  position: Omit<ReadingPosition, "at" | "dismissed">,
  store = browserStore(),
  now = new Date(),
) {
  const current = readPosition(store);
  if (
    current &&
    current.book === position.book &&
    current.chapter === position.chapter &&
    current.anchor === position.anchor &&
    current.translation === position.translation &&
    !current.dismissed
  )
    return current;
  const next = positionSchema.safeParse({ ...position, at: now.toISOString() });
  if (!next.success) return null;
  try {
    store?.setItem(positionKey, JSON.stringify(next.data));
    window.dispatchEvent(new Event("scholion-position"));
  } catch {
    /* Reading continues when local storage is blocked. */
  }
  return next.data;
}

export function dismissPosition(store = browserStore()) {
  const current = readPosition(store);
  if (!current) return;
  try {
    store?.setItem(
      positionKey,
      JSON.stringify({ ...current, dismissed: true }),
    );
    window.dispatchEvent(new Event("scholion-position"));
  } catch {
    /* Dismissal lasts for this view when storage is blocked. */
  }
}
