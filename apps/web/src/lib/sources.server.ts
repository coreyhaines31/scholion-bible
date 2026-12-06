import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { cache } from "react";
export type Source = {
  id: string;
  title: string;
  license: string;
  licenseUrl?: string;
  url: string;
  attribution: string;
  attributionUrl?: string;
  fetchedAt: string;
  notes?: string;
  upstream?: { url: string; sha256: string };
  files: { path: string; sha256: string }[];
};
export const getSourceManifest = cache(
  async () =>
    JSON.parse(
      await readFile(resolve(process.cwd(), "../../data/sources.json"), "utf8"),
    ) as { version: number; sources: Source[] },
);
