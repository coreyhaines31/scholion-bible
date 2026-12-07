import { afterEach, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import {
  downloadPack,
  selectedAssets,
  type Catalog,
  type PackAsset,
} from "./offline";
const asset = (
  url: string,
  category: string,
  translation?: string,
): PackAsset => ({
  url,
  category,
  translation,
  bytes: 4,
  sha256: createHash("sha256").update("text").digest("hex"),
});
const catalog = (assets: PackAsset[]): Catalog => ({
  version: 1,
  revision: "1234567890abcdef",
  assets,
});
const jonah = () =>
  [1, 2, 3, 4].map((chapter) =>
    asset(
      `/data/translations/e2t/jonah/${chapter}.json`,
      "translations",
      "e2t",
    ),
  );
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it.each([
  ["an older catalog without the selected edition", () => []],
  ["a catalog missing a selected chapter", () => jonah().slice(0, 3)],
] as const)("rejects %s before changing saved data", async (_, chapters) => {
  const open = vi.fn(async () => ({
    match: async () => undefined,
    put: vi.fn(),
  }));
  const saved = vi.fn();
  vi.stubGlobal("location", { origin: "https://example.test" });
  vi.stubGlobal("caches", { open });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("text")),
  );
  vi.stubGlobal("localStorage", { setItem: saved });
  await expect(
    downloadPack(
      catalog(chapters()),
      { translations: ["e2t"], study: false, visuals: false },
      new AbortController().signal,
      () => {},
    ),
  ).rejects.toThrow("Update the offline reader");
  expect(open).not.toHaveBeenCalled();
  expect(saved).not.toHaveBeenCalled();
});
it("selects chosen translations and study chunks without duplicate aggregate lexicons", () => {
  const source = catalog([
    asset("/data/translations/bsb/john/1.json", "translations", "bsb"),
    asset("/data/translations/kjv/john/1.json", "translations", "kjv"),
    asset("/data/search/bsb.json", "search"),
    asset("/data/search/kjv.json", "search"),
    asset("/data/lexicon/greek.json", "lexicon"),
    asset("/data/lexicon/chunks/g0.json", "lexicon"),
    asset("/art/one.webp", "art"),
    asset("/data/daily.json", "daily"),
  ]);
  expect(
    selectedAssets(source, {
      translations: ["bsb"],
      study: true,
      visuals: false,
    }).map((value) => value.url),
  ).toEqual([
    "/data/translations/bsb/john/1.json",
    "/data/search/bsb.json",
    "/data/lexicon/chunks/g0.json",
    "/data/daily.json",
  ]);
});
it("checks source bytes before caching and resumes a verified file without downloading it again", async () => {
  const files = new Map<string, Response>(),
    fetcher = vi.fn(async () => new Response("text")),
    saved = vi.fn();
  vi.stubGlobal("location", { origin: "https://example.test" });
  vi.stubGlobal("caches", {
    open: async () => ({
      match: async (url: string) => files.get(url),
      put: async (url: string, response: Response) => {
        files.set(url, response);
      },
    }),
  });
  vi.stubGlobal("fetch", fetcher);
  vi.stubGlobal("localStorage", { setItem: saved });
  const source = catalog(jonah());
  for (const asset of source.assets.slice(0, 3))
    files.set(asset.url, new Response("text"));
  const save = () =>
    downloadPack(
      source,
      { translations: ["e2t"], study: false, visuals: false },
      new AbortController().signal,
      () => {},
    );
  await save();
  await save();
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(saved).toHaveBeenCalledTimes(2);
  files.delete(source.assets[3].url);
  fetcher.mockImplementation(async () => new Response("bad!"));
  await expect(save()).rejects.toThrow("changed during download");
  expect(files.has(source.assets[3].url)).toBe(false);
  expect(saved).toHaveBeenCalledTimes(2);
});

it("keeps verified files resumable after a browser cache write fails", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const files = new Map<string, Response>();
  const fetcher = vi.fn(async () => new Response("text"));
  const saved = vi.fn();
  let fail = true;
  vi.stubGlobal("location", { origin: "https://example.test" });
  vi.stubGlobal("caches", {
    open: async () => ({
      match: async (url: string) => files.get(url),
      put: async (url: string, response: Response) => {
        if (fail && url.endsWith("/2.json"))
          throw new TypeError("Cache.put() encountered a network error");
        files.set(url, response);
      },
    }),
  });
  vi.stubGlobal("fetch", fetcher);
  vi.stubGlobal("localStorage", { setItem: saved });
  const source = catalog(jonah());
  const save = () =>
    downloadPack(
      source,
      { translations: ["e2t"], study: false, visuals: false },
      new AbortController().signal,
      () => {},
    );
  await expect(save()).rejects.toThrow("Check available storage");
  expect(saved).not.toHaveBeenCalled();
  expect(files.has(source.assets[0].url)).toBe(true);
  fail = false;
  await save();
  expect(fetcher).toHaveBeenCalledTimes(5);
  expect(saved).toHaveBeenCalledTimes(1);
});
