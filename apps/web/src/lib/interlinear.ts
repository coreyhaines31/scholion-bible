import type { PackedToken } from "./model";
import { lexicalId } from "./study";

/** Favor nouns, verbs and adjectives, but keep the source's reading order. */
export function overviewWords(tokens: PackedToken[]) {
  const seen = new Set<string>();
  const all = interlinearVerse(tokens).words.flatMap(({ token, strongs }) => {
    if (!strongs || seen.has(strongs)) return [];
    seen.add(strongs);
    return [token];
  });
  const preview = all.filter(
    (token) => token[6] && /(?:^|\| )(?:N|V|Adj|A)-/.test(token[4]),
  );
  for (const token of all) {
    if (preview.length >= 3) break;
    if (!preview.includes(token)) preview.push(token);
  }
  return { all, preview: preview.slice(0, 5).sort((a, b) => a[1] - b[1]) };
}

export type InterlinearWord = {
  token: PackedToken;
  original: string;
  transliteration: string;
  gloss: string;
  strongs?: string;
};
export type InterlinearVerse = {
  direction: "ltr" | "rtl";
  lang: "grc" | "he";
  words: InterlinearWord[];
};

/**
 * Words of one verse in original-language reading order. Packed tokens hold
 * that order in field 1; English alignment order (fields 7–8) differs and
 * must not be used. Hebrew and Aramaic read right to left.
 */
export function interlinearVerse(tokens: PackedToken[]): InterlinearVerse {
  const words = [...tokens]
    .filter((token) => token[2])
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
    .map((token) => {
      const id = lexicalId(token);
      return {
        token,
        original: token[2],
        transliteration: token[3],
        gloss: token[6],
        ...(id ? { strongs: id } : {}),
      };
    });
  const greek = (words[0]?.token[12] ?? tokens[0]?.[12]) === "greek";
  return {
    direction: greek ? "ltr" : "rtl",
    lang: greek ? "grc" : "he",
    words,
  };
}
