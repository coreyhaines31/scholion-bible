import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { deepStrictEqual } from "node:assert";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = path.join(root, "apps/web");
const editions = JSON.parse(
  await readFile(path.join(root, "data/packs/editions.json"), "utf8"),
) as Record<string, { books: { slug: string; verseCounts: number[] }[] }>;
let samples = 0;
for (const [id, edition] of Object.entries(editions)) {
  for (const book of [edition.books[0], edition.books.at(-1)!]) {
    const chapters = book.verseCounts.flatMap((count, index) =>
      count ? [index + 1] : [],
    );
    const packed = JSON.parse(
      gunzipSync(
        await readFile(
          path.join(web, `server-data/translations/${id}/${book.slug}.json.gz`),
        ),
      ).toString("utf8"),
    );
    for (const chapter of [chapters[0], chapters.at(-1)!]) {
      const original = JSON.parse(
        await readFile(
          path.join(
            root,
            `data/packs/translations/${id}/${book.slug}/${chapter}.json`,
          ),
          "utf8",
        ),
      );
      deepStrictEqual(
        packed[chapter],
        original,
        `Compressed pack differs: ${id}/${book.slug}/${chapter}`,
      );
      samples++;
    }
  }
}
const trace = path.join(
  web,
  ".next/server/app/bible/[translation]/[book]/[chapter]/page.js.nft.json",
);
const files = JSON.parse(await readFile(trace, "utf8")).files as string[];
const paths = [
  ...new Set(files.map((file) => path.resolve(path.dirname(trace), file))),
];
let bytes = 0;
for (const file of paths) {
  if (
    file.startsWith(path.join(root, "data/packs/")) ||
    file.startsWith(path.join(web, "public/data/"))
  )
    throw new Error(
      `Uncompressed browser data traced into a function: ${path.relative(root, file)}`,
    );
  bytes += (await stat(file)).size;
}
const budget = 225 * 1024 * 1024;
if (bytes > budget)
  throw new Error(
    `Reader function trace is ${(bytes / 1024 ** 2).toFixed(1)} MiB; budget is 225 MiB with hosting runtime headroom.`,
  );
const analyticsTrace = path.join(
  web,
  ".next/server/app/api/analytics/[...path]/route.js.nft.json",
);
const analyticsFiles = JSON.parse(await readFile(analyticsTrace, "utf8"))
  .files as string[];
const analyticsPaths = [
  ...new Set(
    analyticsFiles.map((file) =>
      path.resolve(path.dirname(analyticsTrace), file),
    ),
  ),
];
let analyticsBytes = 0;
for (const file of analyticsPaths) {
  if (file.startsWith(path.join(web, "server-data/")))
    throw new Error(
      `Bible data traced into analytics: ${path.relative(root, file)}`,
    );
  analyticsBytes += (await stat(file)).size;
}
console.log(
  JSON.stringify({
    compressedChapterSamples: samples,
    readerFunctionFiles: paths.length,
    readerFunctionBytes: bytes,
    budgetBytes: budget,
    analyticsFunctionFiles: analyticsPaths.length,
    analyticsFunctionBytes: analyticsBytes,
  }),
);
