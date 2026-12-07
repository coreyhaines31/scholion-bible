import { chapterNumbers, editions, type Translation } from "./model";
export type PackAsset = {
  url: string;
  sha256: string;
  bytes: number;
  category: string;
  translation?: string;
};
export type Catalog = {
  version: number;
  revision: string;
  assets: PackAsset[];
};
export type DownloadChoice = {
  translations: Translation[];
  study: boolean;
  visuals: boolean;
};
export const downloadKey = "scholion.offline.v1";
export function dataCacheName(revision: string) {
  return `scholion-data-${revision}`;
}
export function selectedAssets(catalog: Catalog, choice: DownloadChoice) {
  return catalog.assets.filter((asset) =>
    asset.category === "translations"
      ? choice.translations.includes(asset.translation as Translation)
      : asset.category === "search"
        ? (asset.url === "/data/search/annotations.json" &&
            choice.translations.some(
              (id) => editions[id].referenceSystem === "kjv",
            )) ||
          choice.translations.some(
            (translation) => asset.url === `/data/search/${translation}.json`,
          )
        : (asset.category === "editions" &&
            (asset.url === "/data/editions.json" ||
              choice.translations.some(
                (id) => asset.url === `/data/editions/${id}.json`,
              ))) ||
          ["books", "canon", "edition-books", "plans", "daily"].includes(
            asset.category,
          ) ||
          (choice.study &&
            (["language", "crossrefs", "commentary"].includes(asset.category) ||
              (asset.category === "lexicon" &&
                (asset.url.includes("/chunks/") ||
                  asset.url.endsWith("/index.json"))))) ||
          (choice.visuals &&
            ["art", "maps", "places"].includes(asset.category)),
  );
}
export async function getCatalog(): Promise<Catalog> {
  const response = await fetch("/data/catalog.json", { cache: "no-cache" });
  if (!response.ok)
    throw new Error("Connect once to load the download catalog.");
  const catalog = (await response.json()) as Catalog;
  if (
    catalog.version !== 1 ||
    !/^[a-f0-9]{16}$/.test(catalog.revision) ||
    !Array.isArray(catalog.assets)
  )
    throw new Error("Unsupported data catalog");
  return catalog;
}
export async function downloadPack(
  catalog: Catalog,
  choice: DownloadChoice,
  signal: AbortSignal,
  progress: (done: number, total: number, bytes: number) => void,
) {
  if (!choice.translations.length)
    throw new Error("Choose at least one translation.");
  const chapters = new Set(
    catalog.assets
      .filter((asset) => asset.category === "translations")
      .map((asset) => `${asset.translation}:${asset.url}`),
  );
  for (const id of choice.translations)
    for (const book of editions[id].books)
      for (const chapter of chapterNumbers(book))
        if (
          !chapters.has(
            `${id}:/data/translations/${id}/${book.slug}/${chapter}.json`,
          )
        )
          throw new Error(
            "Update the offline reader before saving these editions, then save again.",
          );
  const assets = selectedAssets(catalog, choice),
    cache = await caches.open(dataCacheName(catalog.revision));
  async function store(url: string, response: Response) {
    try {
      await cache.put(url, response);
    } catch (cause) {
      console.warn("An offline source could not be cached:", url, cause);
      throw new Error(
        "The browser couldn’t save a downloaded file. Check available storage, then save again to resume.",
        { cause },
      );
    }
  }
  let cursor = 0,
    done = 0,
    bytes = 0;
  const failure = new AbortController(),
    combined = AbortSignal.any([signal, failure.signal]);
  const jobs = Array.from({ length: 6 }, async () => {
    while (cursor < assets.length) {
      combined.throwIfAborted();
      const asset = assets[cursor++];
      const url = new URL(asset.url, location.origin);
      if (
        url.origin !== location.origin ||
        !/^\/(data|art|maps)\//.test(url.pathname) ||
        !/^[a-f0-9]{64}$/.test(asset.sha256)
      )
        throw new Error("Invalid download asset");
      if (!(await cache.match(asset.url))) {
        const response = await fetch(asset.url, {
          signal: combined,
          cache: "no-store",
        });
        if (!response.ok)
          throw new Error(
            `A file couldn’t download (${response.status}). Retry to resume.`,
          );
        const buffer = await response.clone().arrayBuffer(),
          digest = await crypto.subtle.digest("SHA-256", buffer),
          hash = Array.from(new Uint8Array(digest), (value) =>
            value.toString(16).padStart(2, "0"),
          ).join("");
        if (hash !== asset.sha256 || buffer.byteLength !== asset.bytes)
          throw new Error(
            "A source file changed during download. Refresh before trying again.",
          );
        await store(asset.url, response);
      }
      done++;
      bytes += asset.bytes;
      progress(done, assets.length, bytes);
    }
  });
  try {
    await Promise.all(jobs);
  } catch (error) {
    failure.abort();
    await Promise.allSettled(jobs);
    throw error;
  }
  await store(
    "/data/catalog.json",
    new Response(JSON.stringify(catalog), {
      headers: { "Content-Type": "application/json" },
    }),
  );
  const saved = {
    ...choice,
    revision: catalog.revision,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(downloadKey, JSON.stringify(saved));
  return saved;
}
