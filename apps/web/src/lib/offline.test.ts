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
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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
  const source = catalog([
    asset("/data/translations/bsb/john/1.json", "translations", "bsb"),
  ]);
  const save = () =>
    downloadPack(
      source,
      { translations: ["bsb"], study: false, visuals: false },
      new AbortController().signal,
      () => {},
    );
  await save();
  await save();
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(saved).toHaveBeenCalledTimes(2);
  source.assets.push(
    asset("/data/translations/bsb/john/2.json", "translations", "bsb"),
  );
  fetcher.mockImplementation(async () => new Response("bad!"));
  await expect(save()).rejects.toThrow("changed during download");
  expect(files.has(source.assets[1].url)).toBe(false);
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
  const source = catalog([
    asset("/data/translations/bsb/john/1.json", "translations", "bsb"),
    asset("/data/translations/bsb/john/2.json", "translations", "bsb"),
  ]);
  const save = () =>
    downloadPack(
      source,
      { translations: ["bsb"], study: false, visuals: false },
      new AbortController().signal,
      () => {},
    );
  await expect(save()).rejects.toThrow("Check available storage");
  expect(saved).not.toHaveBeenCalled();
  expect(files.has(source.assets[0].url)).toBe(true);
  fail = false;
  await save();
  expect(fetcher).toHaveBeenCalledTimes(3);
  expect(saved).toHaveBeenCalledTimes(1);
});
