import { getCore } from "../lib/core";
import {
  createFallbackSearch,
  parseReferenceFallback,
  type SearchOptions,
  type SearchPage,
  type CorpusVerse,
} from "../lib/search-fallback";
import {
  editions,
  editionBooks,
  isTranslation,
  type Translation,
} from "../lib/model";

type Engine = {
  search: (query: string, options: SearchOptions) => SearchPage;
  kind: string;
  corpus: CorpusVerse[];
  lexical: boolean;
};
const engines = new Map<Translation, Promise<Engine>>();
let annotations: Promise<CorpusVerse[]> | undefined;
async function engine(translation: Translation) {
  const cached = engines.get(translation);
  if (cached) {
    engines.delete(translation);
    engines.set(translation, cached);
    return cached;
  }
  if (engines.size >= 3) engines.delete(engines.keys().next().value!);
  if (!engines.has(translation))
    engines.set(
      translation,
      (async () => {
        const edition = editions[translation];
        const response = await fetch(`/data/search/${translation}.json`);
        if (!response.ok)
          throw new Error(
            "Search data couldn’t load. Connect once or save this translation for offline use.",
          );
        const corpus = (await response.json()) as CorpusVerse[];
        let lexical = ["bsb", "web", "kjv"].includes(translation);
        if (edition.referenceSystem === "kjv" && !lexical) {
          annotations ??= fetch("/data/search/annotations.json")
            .then((response) => {
              if (!response.ok)
                throw new Error("Lexical search data is not saved.");
              return response.json() as Promise<CorpusVerse[]>;
            })
            .catch((error) => {
              annotations = undefined;
              throw error;
            });
          const shared = await annotations.catch(() => null);
          if (shared) {
            const lookup = new Map(
              shared.map((row) => [
                `${row.book}.${row.chapter}.${row.verse}`,
                row,
              ]),
            );
            for (const row of corpus) {
              const match = lookup.get(
                `${row.book}.${row.chapter}.${row.verse}`,
              );
              row.strongs = match?.strongs ?? [];
              row.lemmas = match?.lemmas ?? [];
            }
            lexical = true;
          }
        }
        for (const row of corpus) {
          row.strongs ??= [];
          row.lemmas ??= [];
        }
        const core =
          edition.referenceSystem === "kjv" &&
          edition.books.every((book) => book.order <= 66)
            ? await getCore()
            : null;
        if (core) {
          const instance = new core.SearchEngine(JSON.stringify(corpus));
          return {
            corpus,
            lexical,
            kind: "wasm",
            search: (query: string, options: SearchOptions) =>
              JSON.parse(
                instance.search(query, JSON.stringify(options)),
              ) as SearchPage,
          };
        }
        return {
          corpus,
          lexical,
          kind: "javascript",
          search: createFallbackSearch(corpus, edition.books),
        };
      })().catch((error) => {
        engines.delete(translation);
        throw error;
      }),
    );
  return engines.get(translation)!;
}
self.onmessage = async (
  event: MessageEvent<{
    seq: number;
    key: string;
    translation: Translation;
    query: string;
    options: SearchOptions;
  }>,
) => {
  const { seq, key, translation, query, options } = event.data;
  if (!isTranslation(translation)) return;
  try {
    const instance = await engine(translation);
    const lexicalQuery = /(?:^|\s)-?(?:[GH]\d+[A-Z]*|lemma:\S+)/i.test(query);
    if (lexicalQuery && !instance.lexical)
      throw new Error(
        "Original-language search is not available for this edition or is not saved offline. Choose BSB, WEB, or KJV.",
      );
    let reference: ReturnType<typeof parseReferenceFallback> | null = null;
    try {
      const parsed = parseReferenceFallback(query, editionBooks(translation));
      if (parsed.verse) {
        const row = instance.corpus.find(
          (row) =>
            row.book === parsed.book &&
            row.chapter === parsed.chapter &&
            (parsed.anchor
              ? row.anchor === parsed.anchor
              : row.verse <= parsed.verse! &&
                Number.parseInt(
                  (row.anchor ?? String(row.verse)).split("-").at(-1)!,
                  10,
                ) >= parsed.verse!),
        );
        if (row) parsed.anchor = row.anchor ?? String(row.verse);
      }
      reference = parsed;
    } catch {
      /* Most searches are words rather than references. */
    }
    const start = performance.now(),
      page = instance.search(query, options);
    self.postMessage({
      seq,
      key,
      reference,
      page,
      milliseconds: performance.now() - start,
      engine: instance.kind,
    });
  } catch (error) {
    self.postMessage({
      seq,
      key,
      error:
        error instanceof Error ? error.message : "Search couldn’t complete.",
    });
  }
};
