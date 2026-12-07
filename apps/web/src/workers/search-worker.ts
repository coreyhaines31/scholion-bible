import { getCore } from "../lib/core";
import {
  createFallbackSearch,
  parseReferenceFallback,
  type SearchOptions,
  type SearchPage,
  type CorpusVerse,
} from "../lib/search-fallback";
import type { Translation } from "../lib/model";

const engines = new Map<
  Translation,
  Promise<(query: string, options: SearchOptions) => SearchPage>
>();
async function engine(translation: Translation) {
  if (!engines.has(translation))
    engines.set(
      translation,
      (async () => {
        const [core, response] = await Promise.all([
          getCore(),
          fetch(`/data/search/${translation}.json`),
        ]);
        if (!response.ok)
          throw new Error(
            "Search data couldn’t load. Connect once or save this translation for offline use.",
          );
        const text = await response.text();
        if (core) {
          const instance = new core.SearchEngine(text);
          return (query: string, options: SearchOptions) =>
            JSON.parse(
              instance.search(query, JSON.stringify(options)),
            ) as SearchPage;
        }
        return createFallbackSearch(JSON.parse(text) as CorpusVerse[]);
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
  if (!["bsb", "kjv", "web"].includes(translation)) return;
  try {
    const core = await getCore();
    let reference = null;
    try {
      reference = core
        ? JSON.parse(core.parse_reference(query))
        : parseReferenceFallback(query);
    } catch {
      /* Most searches are words rather than references. */
    }
    const search = await engine(translation),
      start = performance.now(),
      page = search(query, options);
    self.postMessage({
      seq,
      key,
      reference,
      page,
      milliseconds: performance.now() - start,
      engine: core ? "wasm" : "javascript",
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
