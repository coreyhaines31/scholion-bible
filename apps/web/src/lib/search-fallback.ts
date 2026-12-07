import { books, type Book } from "./model";
export type Reference = {
  book: number;
  chapter: number;
  verse?: number | null;
  endChapter?: number | null;
  endVerse?: number | null;
  anchor?: string;
};
export type CorpusVerse = {
  book: number;
  chapter: number;
  verse: number;
  text: string;
  strongs?: string[];
  lemmas?: string[];
  anchor?: string;
  label?: string;
  sourceReference?: string;
};
export type SearchOptions = {
  book?: number;
  testament?: "OT" | "NT" | "DC";
  offset?: number;
  limit?: number;
};
export type SearchPage = {
  total: number;
  offset: number;
  hits: Omit<CorpusVerse, "strongs" | "lemmas">[];
};
const compact = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]/g, "");
const aliases: Record<string, string> = {
  jn: "john",
  jhn: "john",
  mt: "matthew",
  matt: "matthew",
  mk: "mark",
  lk: "luke",
  "1co": "1-corinthians",
  "2co": "2-corinthians",
  "1cor": "1-corinthians",
  "2cor": "2-corinthians",
  ps: "psalms",
  psalm: "psalms",
  rev: "revelation",
  songofsolomon: "song-of-songs",
  sos: "song-of-songs",
};
function distance(left: string, right: string) {
  let row = Array.from({ length: right.length + 1 }, (_, i) => i);
  for (let i = 0; i < left.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < right.length; j++)
      next.push(
        Math.min(
          row[j] + Number(left[i] !== right[j]),
          row[j + 1] + 1,
          next[j] + 1,
        ),
      );
    row = next;
  }
  return row[right.length];
}
export function resolveBook(
  value: string,
  available: Book[] = books,
  allowFuzzy = true,
): Book {
  const input = compact(
    value
      .replace(/^III\s+/i, "3 ")
      .replace(/^II\s+/i, "2 ")
      .replace(/^I\s+/i, "1 "),
  );
  if (/^[0-9]/.test(input) && !/^[1234]/.test(input))
    throw new Error("Invalid book ordinal");
  const direct = available.find(
    (book) =>
      [compact(book.name), compact(book.slug), compact(book.code)].includes(
        input,
      ) || book.slug === aliases[input],
  );
  if (direct) return direct;
  if (!allowFuzzy) throw new Error("Unknown Bible book");
  const scores = available
    .filter((book) => !/^\d/.test(input) || input[0] === book.slug[0])
    .map((book) => ({
      book,
      score: Math.min(
        distance(input, compact(book.name)),
        distance(input, compact(book.slug)),
      ),
    }))
    .sort((a, b) => a.score - b.score);
  if (
    input.length >= 4 &&
    scores[0]?.score <= 2 &&
    scores[0].score < scores[1]?.score
  )
    return scores[0].book;
  throw new Error("Unknown or ambiguous Bible book");
}
export function parseReferenceFallback(
  input: string,
  available: Book[] = books,
): Reference {
  if (input.length > 160) throw new Error("Reference is too long");
  const match = input
    .trim()
    .match(/^(.+?)(\d+(?::\d+[a-z]*)?(?:\s*[-–—]\s*\d+(?::\d+)?[a-z]*)?)?$/i);
  if (!match) throw new Error("Enter a valid reference");
  const book = resolveBook(match[1], available, match[2] !== undefined),
    parts = (match[2] ?? "1").replace(/\s/g, "").split(/[-–—]/),
    start = parts[0].split(":").map((value) => Number.parseInt(value, 10)),
    end = parts[1]?.split(":").map((value) => Number.parseInt(value, 10));
  const ref: Reference = {
    book: book.order,
    chapter: start[0],
    verse: start[1] ?? null,
    endChapter: end ? (end.length > 1 || !start[1] ? end[0] : start[0]) : null,
    endVerse: end ? (end.length > 1 ? end[1] : start[1] ? end[0] : null) : null,
  };
  const anchor = parts[0].split(":")[1];
  if (anchor && /[a-z]/i.test(anchor)) {
    if (!book.anchors?.[String(ref.chapter)]?.includes(anchor.toLowerCase()))
      throw new Error("Unknown source verse label");
    ref.anchor = anchor.toLowerCase();
  }
  for (const [chapter, verse] of [
    [ref.chapter, ref.verse],
    [ref.endChapter ?? ref.chapter, ref.endVerse],
  ]) {
    const count = book.verseCounts[Number(chapter) - 1];
    if (
      !count ||
      (verse !== null &&
        verse !== undefined &&
        (Number(verse) < 1 || Number(verse) > count))
    )
      throw new Error("Reference is outside this book");
  }
  if (
    (ref.endChapter || ref.endVerse) &&
    ((ref.endChapter ?? ref.chapter) < ref.chapter ||
      (ref.endChapter === ref.chapter &&
        (ref.endVerse ?? 999) < (ref.verse ?? 1)))
  )
    throw new Error("Range ends before it starts");
  return ref;
}
export function normalizeSearch(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("ς", "σ")
    .replace(/['’ʼ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
function strong(value: string) {
  const match = value.match(/^([gh])(\d+)([a-z]*)$/i);
  return match
    ? `${match[1].toUpperCase()}${Number(match[2])}${match[3].toUpperCase()}`
    : null;
}
export function createFallbackSearch(
  corpus: CorpusVerse[],
  available: Book[] = books,
) {
  const rows = corpus.map((verse) => ({
    verse,
    normalized: ` ${normalizeSearch(verse.text)} `,
  }));
  return (query: string, options: SearchOptions = {}): SearchPage => {
    if ([...query].length > 200)
      throw new Error("Keep a search under 200 characters");
    if ((query.match(/"/g)?.length ?? 0) % 2)
      throw new Error("Close the quotation mark to search a phrase");
    const parts = query.match(/-?"[^"]*"|\S+/g) ?? [],
      terms: { field: string; value: string; excluded: boolean }[] = [];
    let selectedBook = options.book;
    for (const raw of parts) {
      const excluded = raw.startsWith("-"),
        value = raw.replace(/^-/, "").replaceAll('"', "");
      if (/^(book|in):/i.test(value)) {
        if (excluded) throw new Error("Use the book filter to select a book");
        const book = resolveBook(
          value.slice(value.indexOf(":") + 1),
          available,
        ).order;
        if (selectedBook && book !== selectedBook)
          return { total: 0, offset: options.offset ?? 0, hits: [] };
        selectedBook = book;
        continue;
      }
      const id = strong(value),
        field = value.toLowerCase().startsWith("lemma:")
          ? "lemma"
          : id
            ? "strong"
            : "text";
      const normalized = normalizeSearch(
        field === "lemma" ? value.slice(6) : value,
      );
      if (id || normalized)
        terms.push({
          field,
          value:
            id ??
            (field === "text"
              ? ` ${normalized}${value.endsWith("*") ? "" : " "}`
              : normalized),
          excluded,
        });
    }
    const offset = Math.max(0, options.offset ?? 0),
      limit = Math.max(1, Math.min(200, options.limit ?? 50)),
      hits: SearchPage["hits"] = [];
    let total = 0;
    if (!terms.length && !selectedBook && !options.testament)
      return { total, offset, hits };
    for (const { verse, normalized } of rows) {
      if (
        (selectedBook && verse.book !== selectedBook) ||
        (options.testament &&
          available.find((book) => book.order === verse.book)?.testament !==
            options.testament)
      )
        continue;
      if (
        !terms.every((term) => {
          const found =
            term.field === "text"
              ? normalized.includes(term.value)
              : term.field === "strong"
                ? verse.strongs?.some((value) => strong(value) === term.value)
                : verse.lemmas?.some(
                    (lemma) => normalizeSearch(lemma) === term.value,
                  );
          return term.excluded ? !found : found;
        })
      )
        continue;
      if (total >= offset && hits.length < limit) {
        const { book, chapter, text, sourceReference } = verse;
        hits.push({
          book,
          chapter,
          verse: verse.verse,
          text,
          ...(verse.anchor ? { anchor: verse.anchor } : {}),
          ...(verse.label ? { label: verse.label } : {}),
          ...(sourceReference ? { sourceReference } : {}),
        });
      }
      total++;
    }
    return { total, offset, hits };
  };
}
