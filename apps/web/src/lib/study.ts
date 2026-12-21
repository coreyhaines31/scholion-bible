import type { LexiconGroup, PackedToken } from "./model";

export function languageName(token: PackedToken) {
  const language = token[12];
  return language.charAt(0).toUpperCase() + language.slice(1);
}

const chunks = new Map<string, Promise<Record<string, LexiconGroup>>>();
export function lexicalId(token: PackedToken) {
  return token[5][0] ?? token[9][0]?.replace(/[a-z]+$/i, "");
}
export async function loadLexicon(id: string) {
  if (!/^[GH][1-9]\d{0,5}$/i.test(id)) throw new Error("Invalid lexical ID");
  const normalized = id.toUpperCase(),
    chunk = `${normalized[0].toLowerCase()}${Math.floor(Number(normalized.slice(1)) / 100)}`;
  if (!chunks.has(chunk))
    chunks.set(
      chunk,
      fetch(`/data/lexicon/chunks/${chunk}.json`)
        .then((response) => {
          if (!response.ok)
            throw new Error(
              "The word entry couldn’t load. Save study tools for offline reading in Settings.",
            );
          return response.json();
        })
        .catch((error) => {
          chunks.delete(chunk);
          throw error;
        }),
    );
  const group = (await chunks.get(chunk)!)[normalized];
  if (!group)
    throw new Error("This source does not contain that lexical entry.");
  return group;
}

export function alignedSegments(text: string, tokens: PackedToken[]) {
  const chars = Array.from(text),
    output: { text: string; token?: PackedToken }[] = [];
  let cursor = 0;
  for (const token of [...tokens]
    .filter((token) => token[7] !== null && token[8] !== null)
    .sort((a, b) => a[7]! - b[7]! || a[0] - b[0])) {
    const start = token[7]!,
      end = token[8]!;
    if (start < cursor || end <= start || end > chars.length) continue;
    if (start > cursor)
      output.push({ text: chars.slice(cursor, start).join("") });
    output.push({ text: chars.slice(start, end).join(""), token });
    cursor = end;
  }
  if (cursor < chars.length)
    output.push({ text: chars.slice(cursor).join("") });
  return output;
}
