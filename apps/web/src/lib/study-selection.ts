import type { PackedToken } from "./model";

export type StudyState = {
  visible: boolean;
  tab: string;
  verse: number;
  anchor?: string;
  token: PackedToken | null;
};
export type StudyTarget =
  { kind: "word"; token: PackedToken } | { kind: "verse"; anchor: string };

/**
 * True when a click on `target` would open exactly what the study panel
 * already shows. Such a click clears the selection instead.
 */
export function isCurrentStudy(
  current: StudyState | null,
  target: StudyTarget,
): boolean {
  if (!current?.visible) return false;
  return target.kind === "word"
    ? current.tab === "word" && current.token?.[0] === target.token[0]
    : (current.tab === "notes" || current.tab === "study") &&
        (current.anchor ?? String(current.verse)) === target.anchor;
}

const interactive =
  "a, button, input, select, textarea, summary, label, [role='button'], [contenteditable]";

/**
 * A click in the reading area clears the selection unless it lands on a
 * control (which has its own action) or ends a drag that selected text.
 */
export function clearsSelection(
  target: { closest(selector: string): unknown } | null,
  textSelected: boolean,
): boolean {
  return !textSelected && !!target && !target.closest(interactive);
}

/** A mostly vertical downward drag on the mobile sheet header dismisses it. */
export function isDismissSwipe(dy: number, dx: number): boolean {
  return dy > 64 && dy > Math.abs(dx) * 1.5;
}
