import { z } from "zod";
import { books } from "./model";

export type TrailStop = { book: string; chapter: number; verse: number };
export const trailKey = "scholion.trail.v1";
export const MAX_TRAIL = 12;

const stop = z
  .strictObject({
    book: z.string(),
    chapter: z.number().int().positive(),
    verse: z.number().int().positive(),
  })
  .refine((value) => {
    const book = books.find((item) => item.slug === value.book);
    const count = book?.verseCounts[value.chapter - 1];
    return !!count && value.verse <= count;
  });
const trailSchema = z.array(stop).max(MAX_TRAIL);

export const sameStop = (a: TrailStop, b: TrailStop) =>
  a.book === b.book && a.chapter === b.chapter && a.verse === b.verse;

export function stopLabel(value: TrailStop) {
  const book = books.find((item) => item.slug === value.book);
  return `${book?.name ?? value.book} ${value.chapter}:${value.verse}`;
}

/**
 * Following a reference from `from` to `to`, like browser history: from the
 * newest stop it extends the trail; from an earlier stop it drops the stops
 * after it; from a passage outside the trail it starts a new one.
 */
export function followReference(
  trail: TrailStop[],
  from: TrailStop,
  to: TrailStop,
): TrailStop[] {
  const index = trail.findLastIndex((item) => sameStop(item, from));
  const base = index === -1 ? [from] : trail.slice(0, index + 1);
  if (sameStop(base.at(-1)!, to)) return base;
  return [...base, to].slice(-MAX_TRAIL);
}

export function parseTrail(raw: string | null): TrailStop[] {
  if (!raw || raw.length > 4096) return [];
  try {
    const result = trailSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}

export function readTrail() {
  try {
    return parseTrail(sessionStorage.getItem(trailKey));
  } catch {
    return [];
  }
}

export function writeTrail(trail: TrailStop[]) {
  try {
    if (trail.length) sessionStorage.setItem(trailKey, JSON.stringify(trail));
    else sessionStorage.removeItem(trailKey);
  } catch {
    /* The trail is a convenience; reading continues without it. */
  }
  window.dispatchEvent(new Event("scholion-trail"));
}

/** The text appended to the starting verse's note by “Save to note”. */
export function trailNoteText(trail: TrailStop[]) {
  return `Reference trail: ${trail.map(stopLabel).join(" → ")}`;
}

export function appendTrail(existing: string, trail: TrailStop[]) {
  const line = trailNoteText(trail);
  return existing.trim() ? `${existing.trimEnd()}\n\n${line}` : line;
}
