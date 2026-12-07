import { readFile, writeFile, mkdir } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import path from "node:path";
const exec = promisify(execFile),
  root = fileURLToPath(new URL("../../../", import.meta.url));
type Row = {
  path: string;
  eligible: boolean;
  family: string;
  title: string;
  description: string;
  term?: { name: string; code: string };
  capabilities?: Record<string, number>;
};
const registry = JSON.parse(
  await readFile(
    path.join(root, "apps/web/src/generated/seo-registry.json"),
    "utf8",
  ),
) as {
  origin: string;
  rows: Row[];
  families: string[];
  sourceRevision: string;
  eligibleHash: string;
};
const origin =
    process.env.SEO_AUDIT_ORIGIN ?? "https://scholion-review.localhost:1355",
  live = process.env.SEO_AUDIT_INDEXING === "enabled",
  canonicalHost = new URL(origin).origin === registry.origin,
  errors: string[] = [];
async function request(route: string, host = origin) {
  const { stdout } = await exec(
    "curl",
    [
      "--silent",
      "--show-error",
      "--max-time",
      "25",
      "-A",
      "Googlebot",
      "-D",
      "-",
      `${host}${route}`,
    ],
    { maxBuffer: 12 * 1024 * 1024 },
  );
  const split = stdout.indexOf("\r\n\r\n"),
    headers = stdout.slice(0, split),
    html = stdout.slice(split + 4);
  return {
    status: Number(headers.match(/^HTTP\/\S+ (\d+)/)?.[1]),
    headers,
    html,
  };
}
async function parallel<T>(items: T[], action: (item: T) => Promise<void>) {
  let cursor = 0;
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (cursor < items.length) await action(items[cursor++]);
    }),
  );
}
function check(condition: unknown, message: string) {
  if (!condition) errors.push(message);
}
const readiness = await request("/bible");
if (readiness.status !== 200 || !readiness.html.includes("Scholion"))
  throw new Error(
    `Review server is not ready at ${origin}: HTTP ${readiness.status}`,
  );
const pages = new Map<string, Awaited<ReturnType<typeof request>>>();
const hubs = registry.rows.filter((row) => row.family === "site-hubs");
await parallel(hubs, async (row) => {
  pages.set(row.path, await request(row.path));
});
const samples = [
  "/bible/bsb/genesis/1",
  "/bible/bsb/john/1",
  "/bible/kjv/john/3",
  "/bible/web/psalms/23",
  "/bible/bsb/psalms/119",
  "/bible/bsb/obadiah/1",
  "/bible/web/romans/16",
  "/bible/bsb/acts/8",
  "/bible/e2t/jonah/1",
  "/bible/jps/genesis/1",
  "/bible/pev/psalms/121",
  "/bible/etheridge/2-thessalonians/3",
  "/strongs/g3056",
  "/strongs/h7225",
  "/plans/seven-days-in-john",
  "/search?q=G3056",
  "/library",
  "/settings",
  "/plans/import",
  "/today",
];
await parallel(samples, async (route) => {
  pages.set(route, await request(route));
});
for (const [route, result] of pages) {
  check(result.status === 200, `${route}: HTTP ${result.status}`);
  const canonical = [
    ...result.html.matchAll(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/g),
  ].map((match) => match[1]);
  check(
    canonical.length === 1 &&
      new URL(canonical[0]).href ===
        new URL(route.split("?")[0], registry.origin).href,
    `${route}: expected one production canonical, got ${canonical.join(", ")}`,
  );
  check(
    (result.html.match(/<h1\b/g) ?? []).length === 1,
    `${route}: expected one H1`,
  );
  check(/<title>[^<]+<\/title>/.test(result.html), `${route}: missing title`);
  const candidate = registry.rows.find(
      (row) => row.path === route.split("?")[0],
    ),
    shouldIndex = live && candidate?.eligible;
  const noindex = /<meta\b[^>]*name="robots"[^>]*content="[^"]*noindex/.test(
    result.html,
  );
  check(
    shouldIndex ? !noindex : noindex,
    `${route}: incorrect robots metadata`,
  );
  const blockedHeader = /x-robots-tag:[^\r\n]*noindex/i.test(result.headers);
  if (!live || !canonicalHost)
    check(blockedHeader, `${route}: preview header missing noindex`);
  else if (shouldIndex)
    check(
      !blockedHeader,
      `${route}: indexable page blocked by response header`,
    );
  if (candidate)
    check(
      result.html.includes(`name="description" content="`),
      `${route}: missing description`,
    );
  for (const match of result.html.matchAll(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
  )) {
    try {
      const schema = JSON.parse(match[1]);
      check(
        schema["@context"] === "https://schema.org" &&
          Array.isArray(schema["@graph"]),
        `${route}: malformed schema graph`,
      );
      if (candidate?.term) {
        const term = schema["@graph"].find(
          (node: Record<string, unknown>) => node["@type"] === "DefinedTerm",
        );
        check(
          term?.name === candidate.term.name &&
            term?.termCode === candidate.term.code,
          `${route}: lexical schema differs from the source term`,
        );
      }
    } catch {
      errors.push(`${route}: invalid JSON-LD`);
    }
  }
  if (candidate)
    check(
      result.html.includes('type="application/ld+json"'),
      `${route}: source page missing schema`,
    );
  if (/^\/bible\/\w+\/[^/]+\/\d+$/.test(route)) {
    check(
      result.html.includes('id="v1"'),
      `${route}: missing server-rendered passage`,
    );
    if (candidate?.capabilities?.commentarySections)
      check(
        result.html.includes("Matthew Henry"),
        `${route}: missing commentary`,
      );
    if (candidate?.capabilities?.alignedTokens)
      check(
        result.html.includes("STEP Bible"),
        `${route}: missing word sources`,
      );
  }
}
function internalLinks(html: string) {
  const clean = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  return [...clean.matchAll(/<a\b[^>]*href="([^"]+)"/g)].flatMap((match) => {
    try {
      const url = new URL(match[1].replace(/&amp;/g, "&"), registry.origin);
      return url.origin === registry.origin && !url.search ? [url] : [];
    } catch {
      errors.push("Invalid rendered internal URL");
      return [];
    }
  });
}
const referenceTargets = new Set<string>();
for (const route of samples.filter((value) => value.startsWith("/bible/")))
  for (const url of internalLinks(pages.get(route)!.html))
    if (url.pathname.startsWith("/bible/") && /^#v/.test(url.hash))
      referenceTargets.add(url.pathname);
await parallel([...referenceTargets], async (route) => {
  const result = pages.get(route) ?? (await request(route));
  check(
    result.status === 200,
    `Connected passage ${route}: HTTP ${result.status}`,
  );
});
const editions = JSON.parse(
  await readFile(path.join(root, "data/packs/editions.json"), "utf8"),
) as Record<string, { books: { slug: string; verseCounts: number[] }[] }>;
let publishedBooksAudited = 0;
for (const [edition, metadata] of Object.entries(editions))
  for (const book of metadata.books) {
    const route = `/bible/${edition}/${book.slug}`,
      result = pages.get(route);
    if (!result) continue;
    const published = book.verseCounts.flatMap((count, index) =>
        count > 0 ? [index + 1] : [],
      ),
      links = internalLinks(result.html)
        .map((url) => url.pathname)
        .filter((target) => target.startsWith(`${route}/`)),
      expected = published.map((chapter) => `${route}/${chapter}`),
      text = result.html
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")
        .replace(/<!--.*?-->/g, "")
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ");
    check(
      links.length === expected.length &&
        expected.every((url) => links.includes(url)),
      `${route}: chapter links differ from published source chapters`,
    );
    check(
      text.includes(`${published.length} published chapter`),
      `${route}: displayed chapter count differs from the source`,
    );
    check(
      registry.rows
        .find((row) => row.path === route)
        ?.description.includes(`${published.length} published chapter`),
      `${route}: metadata chapter count differs from the source`,
    );
    publishedBooksAudited++;
  }
const previewOrigin = process.env.SEO_AUDIT_PREVIEW_ORIGIN;
if (previewOrigin)
  await parallel(
    ["/", "/bible/bsb/john/3", "/strongs/g3056"],
    async (route) => {
      const result = await request(route, previewOrigin);
      check(
        result.status === 200,
        `Review host ${route}: HTTP ${result.status}`,
      );
      check(
        /x-robots-tag:[^\r\n]*noindex/i.test(result.headers),
        `Review host ${route}: response header missing noindex`,
      );
      const canonical = result.html.match(
        /<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/,
      )?.[1];
      check(
        canonical &&
          new URL(canonical).href === new URL(route, registry.origin).href,
        `Review host ${route}: incorrect canonical`,
      );
    },
  );
const graph = new Map<string, string[]>();
for (const row of hubs) {
  graph.set(
    row.path,
    internalLinks(pages.get(row.path)!.html).map((url) => url.pathname),
  );
}
const reachable = new Set(["/"]),
  queue = ["/"];
while (queue.length)
  for (const target of graph.get(queue.shift()!) ?? [])
    if (!reachable.has(target)) {
      reachable.add(target);
      queue.push(target);
    }
const orphans = registry.rows
  .filter((row) => row.eligible && !reachable.has(row.path))
  .map((row) => row.path);
check(
  orphans.length === 0,
  `${orphans.length} eligible routes have no path through rendered hub links`,
);
const sitemap = await request("/sitemap.xml"),
  mapUrls = [...sitemap.html.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => match[1],
  );
check(sitemap.status === 200, "Sitemap index unavailable");
check(
  mapUrls.length === (live ? registry.families.length : 0),
  "Sitemap families differ from indexing policy",
);
const listed = new Set<string>();
await parallel(mapUrls, async (url) => {
  check(
    url.startsWith(`${registry.origin}/sitemaps/`),
    "Sitemap has a noncanonical host",
  );
  const result = await request(new URL(url).pathname);
  check(result.status === 200, `${url}: unavailable shard`);
  const urls = [...result.html.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => match[1],
  );
  check(
    urls.length <= 50000 && Buffer.byteLength(result.html) < 50_000_000,
    `${url}: exceeds sitemap limits`,
  );
  for (const value of urls) {
    check(!listed.has(value), `Duplicate sitemap URL ${value}`);
    listed.add(value);
  }
});
const expected = new Set(
  live
    ? registry.rows
        .filter((row) => row.eligible)
        .map((row) => `${registry.origin}${row.path}`)
    : [],
);
check(
  expected.size === listed.size &&
    [...expected].every((url) => listed.has(url)),
  "Sitemap URLs differ from eligible canonical routes",
);
for (const route of [
  "/bible/bsb/john/99",
  "/bible/bsb/not-a-book/1",
  "/bible/constructor/john/1",
  "/strongs/g999999",
  "/strongs/greek/999",
  "/plans/not-a-plan",
])
  check(
    (await request(route)).status === 404,
    `${route}: invalid input did not return 404`,
  );
for (const [route, target] of [
  ["/bible/WEB/psalm/023", "/bible/web/psalms/23"],
  ["/strongs/G003056", "/strongs/g3056"],
  ["/strongs/greek", "/strongs/greek/1"],
]) {
  const result = await request(route);
  check(
    result.status === 308 &&
      result.headers
        .toLowerCase()
        .includes(`location: ${target.toLowerCase()}`),
    `${route}: missing permanent canonical redirect`,
  );
}
await mkdir(path.join(root, ".data-cache"), { recursive: true });
const report = {
  origin,
  indexingEnabled: live,
  sourceRevision: registry.sourceRevision,
  eligibleHash: registry.eligibleHash,
  eligibleCandidates: registry.rows.filter((row) => row.eligible).length,
  renderedHubsAudited: hubs.length,
  responseSamples: samples.length,
  connectedPassagesAudited: referenceTargets.size,
  publishedBooksAudited,
  previewOrigin: previewOrigin ?? null,
  reachableCandidates: registry.rows.filter(
    (row) => row.eligible && reachable.has(row.path),
  ).length,
  sitemapUrls: listed.size,
  orphanRoutes: orphans,
  errors,
};
await writeFile(
  path.join(root, ".data-cache/seo-audit.json"),
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  JSON.stringify(
    {
      ...report,
      orphanRoutes: orphans.slice(0, 8),
      errors: errors.slice(0, 20),
      totalErrors: errors.length,
    },
    null,
    2,
  ),
);
if (errors.length) process.exitCode = 1;
