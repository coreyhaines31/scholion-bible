import type { PackedToken } from "./model";

/** The slim place data a chapter page sends to the reader. */
export type ChapterPlace = { id: string; name: string; verses: number[] };
export type PlaceMention = { start: number; end: number; place: string };
type Matcher = { text: string; place: string; verses: Set<number> };

/**
 * Names in the source carry disambiguating numbers ("Beersheba 1"), and
 * mountains are often named without the title ("Horeb" for "Mount Horeb").
 * Names under four letters ("Dan", "Nob", "Ur") are skipped: they collide
 * with people, tribes and ordinary words too often to underline safely.
 */
export function placeNames(name: string) {
  const base = name.replace(/\s+\d+$/, "").trim(),
    names = new Set<string>();
  if (base.length >= 4 && /^\p{Lu}/u.test(base)) names.add(base);
  const mountain = base.match(/^Mount\s+(\p{Lu}[\p{L}’'-]{3,})$/u);
  if (mountain) names.add(mountain[1]);
  return [...names];
}

export function placeMatchers(places: ChapterPlace[]): Matcher[] {
  const matchers = places.flatMap((place) =>
    placeNames(place.name).map((text) => ({
      text,
      place: place.id,
      verses: new Set(place.verses),
    })),
  );
  // Longer names first so "Mount Horeb" wins over "Horeb".
  return matchers.sort((a, b) => b.text.length - a.text.length);
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Case-sensitive, whole-word occurrences of this chapter's place names in
 * one verse. A place is only matched in verses its source references list,
 * so a person or tribe with the same name elsewhere is left alone.
 */
export function findPlaceMentions(
  text: string,
  verse: number,
  matchers: Matcher[],
): PlaceMention[] {
  const chars = Array.from(text),
    taken = new Array<boolean>(chars.length).fill(false),
    mentions: PlaceMention[] = [];
  // Work in code points so offsets agree with the word alignment.
  const offsets: number[] = [];
  let unit = 0;
  for (const char of chars) {
    offsets.push(unit);
    unit += char.length;
  }
  const pointAt = (index: number) => {
    const found = offsets.indexOf(index);
    return found === -1 ? chars.length : found;
  };
  for (const matcher of matchers) {
    if (!matcher.verses.has(verse)) continue;
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{M}\\p{N}-])${escape(matcher.text)}(?![\\p{L}\\p{M}\\p{N}-])`,
      "gu",
    );
    for (const match of text.matchAll(pattern)) {
      const start = pointAt(match.index),
        end = start + Array.from(match[0]).length;
      if (taken.slice(start, end).some(Boolean)) continue;
      taken.fill(true, start, end);
      mentions.push({ start, end, place: matcher.place });
    }
  }
  return mentions.sort((a, b) => a.start - b.start);
}

export type MarkedPiece = {
  text: string;
  token?: PackedToken;
  place?: string;
};

/**
 * Splits aligned word segments at place-name boundaries. Consecutive pieces
 * inside one mention share its place ID; everything else keeps its token so
 * the word-study links around a place name still work.
 */
export function markPlaces(
  segments: { text: string; token?: PackedToken }[],
  mentions: PlaceMention[],
): MarkedPiece[] {
  const pieces: MarkedPiece[] = [];
  let cursor = 0;
  for (const segment of segments) {
    const chars = Array.from(segment.text),
      start = cursor,
      end = cursor + chars.length;
    const cuts = new Set([start, end]);
    for (const mention of mentions)
      for (const edge of [mention.start, mention.end])
        if (edge > start && edge < end) cuts.add(edge);
    const ordered = [...cuts].sort((a, b) => a - b);
    for (let i = 0; i < ordered.length - 1; i++) {
      const from = ordered[i],
        to = ordered[i + 1],
        place = mentions.find(
          (mention) => mention.start <= from && mention.end >= to,
        )?.place;
      pieces.push({
        text: chars.slice(from - start, to - start).join(""),
        ...(segment.token ? { token: segment.token } : {}),
        ...(place ? { place } : {}),
      });
    }
    cursor = end;
  }
  return pieces;
}

/** Groups the pieces of each mention so it renders as one control. */
export function groupPlaces(pieces: MarkedPiece[]) {
  const groups: (
    | { kind: "piece"; piece: MarkedPiece }
    | { kind: "place"; place: string; text: string; token?: PackedToken }
  )[] = [];
  for (const piece of pieces) {
    const last = groups.at(-1);
    if (piece.place && last?.kind === "place" && last.place === piece.place) {
      last.text += piece.text;
      last.token ??= piece.token;
    } else if (piece.place)
      groups.push({
        kind: "place",
        place: piece.place,
        text: piece.text,
        ...(piece.token ? { token: piece.token } : {}),
      });
    else groups.push({ kind: "piece", piece });
  }
  return groups;
}
