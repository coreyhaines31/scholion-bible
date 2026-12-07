import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createHash } from "node:crypto";
const root = fileURLToPath(new URL("../../../", import.meta.url)),
  pack = path.join(root, "data/packs"),
  web = path.join(root, "apps/web");
async function json<T>(name: string): Promise<T> {
  return JSON.parse(await readFile(path.join(pack, name), "utf8"));
}
type Entry = {
  path: string;
  family: string;
  title: string;
  description: string;
  parent: string | null;
  eligible: boolean;
  reason?: string;
  capabilities?: Record<string, number | boolean>;
  term?: { name: string; code: string };
};
type Book = {
  name: string;
  slug: string;
  chapters: number;
  verseCounts: number[];
};
type Word = {
  strong: string;
  lemma: string;
  gloss: string;
  transliteration: string;
  verseCount: number;
  occurrences: number;
};
type Group = { entries: { definition: string }[]; references: string[] };
const books = await json<Book[]>("canon.json"),
  words = await json<Word[]>("lexicon/index.json"),
  catalog = await json<{ revision: string }>("catalog.json"),
  rows: Entry[] = [];
const editions = await json<
  Record<
    string,
    {
      title: string;
      abbreviation: string;
      books: Book[];
      draft: boolean;
      referenceSystem: string;
    }
  >
>("editions.json");
function add(row: Entry) {
  rows.push(row);
}
const hubs = [
  [
    "/",
    "Scholion Bible — A closer reading.",
    "A free study Bible with original words, commentary, cross-references, maps, art, and reading plans.",
  ],
  [
    "/bible",
    "Read the Bible",
    `Browse ${Object.keys(editions).length} free English Bible editions, including modern and historical translations, with edition notes and offline reading.`,
  ],
  [
    "/strongs",
    "Greek & Hebrew lexicons",
    "Explore STEP Bible lexical definitions and their real uses in the Berean alignment.",
  ],
  [
    "/plans",
    "Bible reading plans",
    "Choose a simple schedule, build your own, and keep progress in your browser.",
  ],
  [
    "/explore",
    "Bible maps & art",
    "Explore geographic context and a curated collection of historical Bible art, with passage links and credits.",
  ],
];
for (const [route, title, description] of hubs)
  add({
    path: route,
    family: "site-hubs",
    title,
    description,
    parent: route === "/" ? null : "/",
    eligible: true,
  });
for (const route of ["about", "credits"]) {
  try {
    await access(path.join(web, `src/app/${route}/page.tsx`));
    add({
      path: `/${route}`,
      family: "site-hubs",
      title: route === "about" ? "About Scholion Bible" : "Sources & credits",
      description:
        route === "about"
          ? "Why Scholion exists, the meaning of its name, and how this free study Bible works."
          : "Edition notes, data licenses, attributions, and source checksums for Scholion Bible.",
      parent: "/",
      eligible: true,
    });
  } catch {
    /* Include source pages only when implemented. */
  }
}
const chapterWording = new Map<string, string>();
const orderedEditions = [
  "bsb",
  "web",
  "kjv",
  ...Object.keys(editions).filter((id) => !["bsb", "web", "kjv"].includes(id)),
];
for (const edition of orderedEditions) {
  const metadata = editions[edition];
  const name = metadata.title;
  add({
    path: `/bible/${edition}`,
    family: "site-hubs",
    title: name,
    description: `Read ${metadata.books.length} books in ${name}. Browse published chapters, edition details, and the source license.`,
    parent: "/bible",
    eligible: !metadata.draft,
    ...(metadata.draft ? { reason: "Draft source edition" } : {}),
  });
  for (const book of metadata.books) {
    const publishedChapters = book.verseCounts.filter(
      (count) => count > 0,
    ).length;
    add({
      path: `/bible/${edition}/${book.slug}`,
      family: "site-hubs",
      title: `${book.name} (${edition.toUpperCase()})`,
      description: `Read ${book.name} in ${name}. Browse ${publishedChapters} published ${publishedChapters === 1 ? "chapter" : "chapters"}.`,
      parent: `/bible/${edition}`,
      eligible: !metadata.draft,
      ...(metadata.draft ? { reason: "Draft source edition" } : {}),
    });
    for (let chapter = 1; chapter <= book.chapters; chapter++) {
      if (!book.verseCounts[chapter - 1]) continue;
      const supported =
        metadata.referenceSystem === "kjv" &&
        books.some((item) => item.slug === book.slug);
      const [text, commentary, refs, language] = await Promise.all([
        json<{ verses: { verse: number; text: string }[] }>(
          `translations/${edition}/${book.slug}/${chapter}.json`,
        ),
        supported
          ? json<{ sections: { paragraphs: string[] }[] }>(
              `commentary/${book.slug}/${chapter}.json`,
            )
          : Promise.resolve({ sections: [] }),
        supported
          ? json<{ verses: Record<string, unknown[]> }>(
              `crossrefs/${book.slug}/${chapter}.json`,
            )
          : Promise.resolve({ verses: {} as Record<string, unknown[]> }),
        supported
          ? json<{ verses: { tokens: unknown[] }[] }>(
              `language/${book.slug}/${chapter}.json`,
            )
          : Promise.resolve({ verses: [] }),
      ]);
      const valid =
        text.verses.length === book.verseCounts[chapter - 1] &&
        text.verses.every((row, i) => row.verse === i + 1) &&
        text.verses.some((row) => row.text.length > 0);
      const capabilities = {
        verses: text.verses.length,
        commentarySections: commentary.sections.filter((section) =>
          section.paragraphs.some((value) => value.trim()),
        ).length,
        crossReferences: Object.values(refs.verses).reduce(
          (sum, rows) => sum + rows.length,
          0,
        ),
        alignedTokens: language.verses.reduce(
          (sum, verse) => sum + verse.tokens.length,
          0,
        ),
      };
      const fingerprint = createHash("sha256")
        .update(
          `${book.slug}/${chapter}\n${text.verses.map((row) => row.text.trim().replace(/\s+/g, " ").toLowerCase()).join("\n")}`,
        )
        .digest("hex");
      const duplicate = chapterWording.get(fingerprint);
      const eligible =
        !metadata.draft &&
        supported &&
        valid &&
        !duplicate &&
        capabilities.commentarySections +
          capabilities.crossReferences +
          capabilities.alignedTokens >
          0;
      if (eligible)
        chapterWording.set(
          fingerprint,
          `/bible/${edition}/${book.slug}/${chapter}`,
        );
      add({
        path: `/bible/${edition}/${book.slug}/${chapter}`,
        family: `chapters-${edition}`,
        title: `${book.name} ${chapter} (${edition.toUpperCase()})`,
        description: supported
          ? `Read ${book.name} ${chapter} (${metadata.abbreviation}). Explore cross-references${capabilities.commentarySections ? ", Matthew Henry’s commentary," : ""} and BSB Greek and Hebrew tools.`
          : `Read ${book.name} ${chapter} (${metadata.abbreviation}), with source verse numbering and an edition notice.`,
        parent: `/bible/${edition}/${book.slug}`,
        eligible,
        ...(!eligible
          ? {
              reason: duplicate
                ? `Same chapter wording as ${duplicate}`
                : metadata.draft
                  ? "Draft source edition"
                  : "Source-specific numbering or incomplete sourced study context",
            }
          : {}),
        capabilities,
      });
    }
  }
}
for (const [prefix, language] of [
  ["G", "greek"],
  ["H", "hebrew"],
] as const) {
  const subset = words
      .filter((word) => word.strong.startsWith(prefix))
      .sort((a, b) => Number(a.strong.slice(1)) - Number(b.strong.slice(1))),
    groups = await json<Record<string, Group>>(`lexicon/${language}.json`);
  for (let page = 1; page <= Math.ceil(subset.length / 100); page++)
    add({
      path: `/strongs/${language}/${page}`,
      family: "site-hubs",
      title: `${language === "greek" ? "Greek" : "Hebrew"} lexicon · page ${page}`,
      description: `Browse STEP Bible’s ${language} words by lexical number, with definitions and source-specific verse counts.`,
      parent: "/strongs",
      eligible: true,
    });
  subset.forEach((word, index) => {
    const source = groups[word.strong],
      eligible =
        word.verseCount > 0 &&
        source.references.length > 0 &&
        source.entries.some((entry) => entry.definition.trim().length > 20);
    add({
      path: `/strongs/${word.strong.toLowerCase()}`,
      family: `strongs-${language}`,
      title: `${word.strong} · ${word.transliteration} (${word.lemma}) — ${word.gloss}`,
      description: `${word.strong}: ${word.transliteration}, ${word.gloss}. Read the STEP Bible definition and uses across ${word.verseCount} verses in the Berean alignment.`,
      term: { name: word.lemma, code: word.strong },
      parent: `/strongs/${language}/${Math.floor(index / 100) + 1}`,
      eligible,
      ...(!eligible
        ? {
            reason:
              "No occurrence-backed definition in the shipped Berean alignment",
          }
        : {}),
      capabilities: { verses: word.verseCount, tokens: word.occurrences },
    });
  });
}
for (const plan of await json<
  { slug: string; name: string; description: string; reviewStatus: string }[]
>("plans.json"))
  add({
    path: `/plans/${plan.slug}`,
    family: "plans",
    title: plan.name,
    description: plan.description,
    parent: "/plans",
    eligible: plan.reviewStatus === "approved",
    ...(plan.reviewStatus !== "approved"
      ? { reason: "Public plan curation awaits editorial approval" }
      : {}),
  });
rows.sort((a, b) => a.path.localeCompare(b.path, "en"));
if (new Set(rows.map((row) => row.path)).size !== rows.length)
  throw new Error("Duplicate SEO route");
const eligible = rows.filter((row) => row.eligible),
  families = [...new Set(eligible.map((row) => row.family))].sort();
const output = {
  version: 1,
  origin: "https://scholionbible.com",
  sourceRevision: catalog.revision,
  eligibleHash: createHash("sha256")
    .update(eligible.map((row) => row.path).join("\n"))
    .digest("hex"),
  families,
  rows,
};
await mkdir(path.join(web, "src/generated"), { recursive: true });
await writeFile(
  path.join(web, "src/generated/seo-registry.json"),
  JSON.stringify(output) + "\n",
);
await mkdir(path.join(root, "docs/seo"), { recursive: true });
await writeFile(
  path.join(root, "docs/seo/eligibility-summary.json"),
  JSON.stringify(
    {
      sourceRevision: output.sourceRevision,
      eligibleHash: output.eligibleHash,
      candidates: rows.length,
      eligible: eligible.length,
      excluded: rows.length - eligible.length,
      families: Object.fromEntries(
        families.map((family) => [
          family,
          eligible.filter((row) => row.family === family).length,
        ]),
      ),
      reasons: Object.fromEntries(
        [
          ...new Set(
            rows.filter((row) => !row.eligible).map((row) => row.reason),
          ),
        ].map((reason) => [
          reason!,
          rows.filter((row) => row.reason === reason).length,
        ]),
      ),
    },
    null,
    2,
  ) + "\n",
);
console.log(
  `SEO registry: ${eligible.length} eligible of ${rows.length} source-backed candidates; preview indexing stays disabled.`,
);
