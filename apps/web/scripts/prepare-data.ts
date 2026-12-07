import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { gzipSync } from "node:zlib";
import {
  readFile,
  writeFile,
  mkdir,
  cp,
  readdir,
  rename,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

type Asset = { path: string; sha256: string };
type Source = {
  id: string;
  title: string;
  license: string;
  url: string;
  attribution: string;
  attributionUrl?: string;
  licenseUrl?: string;
  fetchedAt: string;
  notes?: string;
  files: Asset[];
};
const root = fileURLToPath(new URL("../../../", import.meta.url));
const manifestPath = path.join(root, "data/sources.json");
const packRoot = path.join(root, "data/packs");
const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as {
  version: number;
  shippedRoots: string[];
  sources: Source[];
};
const sources = manifest.sources.filter(
  (source) => !["scholion-pack-metadata", "canonical-grid"].includes(source.id),
);
const books = JSON.parse(
  await readFile(path.join(packRoot, "books.json"), "utf8"),
) as {
  slug: string;
  name: string;
  chapters: number;
  code: string;
  order: number;
  testament: string;
}[];
const canon = [];
for (const book of books) {
  const verseCounts = [];
  for (let chapter = 1; chapter <= book.chapters; chapter++) {
    const data = JSON.parse(
      await readFile(
        path.join(packRoot, "translations/kjv", book.slug, `${chapter}.json`),
        "utf8",
      ),
    ) as { verses: { verse: number }[] };
    verseCounts.push(Math.max(...data.verses.map((verse) => verse.verse)));
  }
  canon.push({ ...book, verseCounts });
}
const canonBytes = JSON.stringify(canon) + "\n";
await writeFile(path.join(packRoot, "canon.json"), canonBytes);
sources.push({
  id: "canonical-grid",
  title: "Canonical book and verse grid",
  license: "Public Domain",
  url: "https://ebible.org/eng-kjv/",
  attribution:
    "Canonical reference facts derived from the KJV verse grid. Translation text retains its source notice.",
  fetchedAt: "2026-12-06",
  files: [
    {
      path: "data/packs/canon.json",
      sha256: createHash("sha256").update(canonBytes).digest("hex"),
    },
  ],
});
const unique = new Map<string, Asset>();
for (const source of sources)
  for (const file of source.files) unique.set(file.path, file);
const assets = [];
const translations = new Set<string>();
const stats = {
  books: 0,
  chapters: 0,
  translations: 0,
  versesPerTranslation: 0,
  alignedTokens: 0,
  lexicalEntries: 0,
  crossReferences: 0,
  commentarySections: 0,
  places: 0,
  artworks: 0,
};
for (const asset of [...unique.values()].sort((a, b) =>
  a.path.localeCompare(b.path, "en"),
)) {
  const file = await readFile(path.join(root, asset.path));
  const isData = asset.path.startsWith("data/packs/");
  const relative = isData
    ? asset.path.slice("data/packs/".length)
    : asset.path.slice("apps/web/public/".length);
  const category = relative.split("/")[0].replace(/\.json$/, "");
  if (isData) {
    const data = JSON.parse(file.toString("utf8"));
    if (relative === "books.json") {
      stats.books = data.length;
      stats.chapters = data.reduce(
        (sum: number, book: { chapters: number }) => sum + book.chapters,
        0,
      );
    }
    if (category === "translations") {
      translations.add(relative.split("/")[1]);
      if (relative.startsWith("translations/kjv/"))
        stats.versesPerTranslation += data.verses.length;
    }
    if (category === "language" && relative !== "language/morphology.json")
      stats.alignedTokens += data.verses.reduce(
        (sum: number, verse: { tokens: unknown[] }) =>
          sum + verse.tokens.length,
        0,
      );
    if (
      category === "lexicon" &&
      relative !== "lexicon/index.json" &&
      !relative.startsWith("lexicon/chunks/")
    )
      stats.lexicalEntries += Object.values(
        data as Record<string, { entries: unknown[] }>,
      ).reduce((sum, group) => sum + group.entries.length, 0);
    if (category === "crossrefs")
      stats.crossReferences += Object.values(
        data.verses as Record<string, unknown[]>,
      ).reduce((sum, refs) => sum + refs.length, 0);
    if (category === "commentary")
      stats.commentarySections += data.sections.length;
    if (
      relative === "places/places.json" ||
      relative === "places/places-osm.json"
    )
      stats.places += data.length;
    if (relative === "art.json") stats.artworks = data.length;
  }
  assets.push({
    url: (isData ? "/data/" : "/") + relative,
    sha256: asset.sha256,
    bytes: file.byteLength,
    category,
    ...(category === "translations"
      ? { translation: relative.split("/")[1] }
      : {}),
  });
}
const revision = createHash("sha256")
  .update(JSON.stringify(assets))
  .digest("hex")
  .slice(0, 16);
stats.translations = translations.size;
const catalog = {
  version: 1,
  revision,
  sources: sources.map(({ files, ...source }) => ({
    ...source,
    fileCount: files.length,
  })),
  assets,
  stats,
};
function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([key, item]) => [key, sorted(item)]),
    );
  return value;
}
const encode = (value: unknown) => JSON.stringify(sorted(value)) + "\n";
const catalogBytes = encode(catalog);
await writeFile(path.join(packRoot, "catalog.json"), catalogBytes);
manifest.sources = [
  ...sources,
  {
    id: "scholion-pack-metadata",
    title: "Scholion Bible data-pack catalog",
    license: "CC-BY-4.0",
    url: "https://github.com/coreyhaines31/scholion-bible",
    attribution:
      "Scholion Bible. Pack metadata is CC BY 4.0; source data retains each source license.",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    fetchedAt: "2026-12-06",
    files: [
      {
        path: "data/packs/catalog.json",
        sha256: createHash("sha256").update(catalogBytes).digest("hex"),
      },
    ],
  },
].sort((a, b) => (a.id < b.id ? -1 : 1));
manifest.shippedRoots = manifest.shippedRoots.filter(
  (value) => value !== "apps/web/public/data",
);
await writeFile(manifestPath, encode(manifest));

const target = path.join(root, "apps/web/public/data");
async function files(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    () => [],
  );
  return (
    await Promise.all(
      entries.map(async (entry) =>
        entry.isDirectory()
          ? files(path.join(directory, entry.name))
          : [path.join(directory, entry.name)],
      ),
    )
  ).flat();
}
const expected = new Set(
  (await files(packRoot)).map((file) => path.relative(packRoot, file)),
);
if (
  (await files(target)).some(
    (file) => !expected.has(path.relative(target, file)),
  )
) {
  await mkdir(path.join(root, ".data-cache"), { recursive: true });
  await rename(
    target,
    path.join(root, ".data-cache", `previous-web-pack-${Date.now()}`),
  );
}
await cp(packRoot, target, {
  recursive: true,
  mode: constants.COPYFILE_FICLONE,
});
const serverRoot = path.join(root, "apps/web/server-data");
const chapterGroups = new Map<string, string[]>();
for (const relative of expected) {
  if (relative.startsWith("search/") || relative === "catalog.json") continue;
  if (relative.startsWith("translations/")) {
    const key = path.dirname(relative);
    chapterGroups.set(key, [...(chapterGroups.get(key) ?? []), relative]);
  } else {
    const destination = path.join(serverRoot, relative + ".gz");
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(
      destination,
      gzipSync(await readFile(path.join(packRoot, relative)), { level: 9 }),
    );
  }
}
for (const [key, relatives] of chapterGroups) {
  const chapters = Object.fromEntries(
    await Promise.all(
      relatives.map(async (relative) => [
        path.basename(relative, ".json"),
        JSON.parse(await readFile(path.join(packRoot, relative), "utf8")),
      ]),
    ),
  );
  const destination = path.join(serverRoot, key + ".json.gz");
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(
    destination,
    gzipSync(JSON.stringify(chapters), { level: 9 }),
  );
}
console.log(
  `Prepared data pack v1/${revision}: ${assets.length} assets, ${(assets.reduce((sum, asset) => sum + asset.bytes, 0) / 1_000_000).toFixed(1)} MB. Sources retain separate licenses.`,
);
