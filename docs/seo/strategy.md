# Scholion Bible: programmatic SEO implementation strategy

Research and route contract: 6 December 2026. Domain: `https://scholionbible.com`. This is an implementation plan for the approved free, open-source, personal-study v1. It is not a traffic forecast or evidence that the site is already published/indexed.

Build a useful study library whose pages deserve discovery: complete licensed Scripture, actual original-language data, attributed commentary, connected passages, and relevant curated visuals. The differentiating product is a calm reader with those tools in context. Generating more URLs is not the objective. Google's scaled-content policy addresses pages made chiefly to manipulate search with little user value; it applies regardless of how the pages are produced. [Google spam policies](https://developers.google.com/search/docs/essentials/spam-policies#scaled-content)

## 1. Opportunity and observed search patterns

Current searches and live page inspection show recurring **intent types**, not measured search volumes or reliable rank positions. No paid keyword tool or Search Console data was used. Treat the following as a validated vocabulary for page design, then measure actual impressions after launch.

| Observed query pattern | User's task | Scholion destination | Evidence inspected |
|---|---|---|---|
| `John 1 commentary` | Read the chapter with an identifiable commentator | BSB chapter, commentary section | [BLB John 1](https://www.blueletterbible.org/kjv/jhn/1/1/) exposes chapter text and commentary tools |
| `John 1 interlinear`, `John 1:1 Greek` | Connect English words to Greek, grammar, lexicon | The chapter's word-study/interlinear section; G3056 when selected | [BibleHub John 1:1 interlinear](https://biblehub.com/interlinear/john/1-1.htm) exposes Greek tokens, transliteration, glosses, morphology, and Strong's links |
| `H7225 meaning` | Identify a Hebrew word and follow its uses | `/strongs/h7225` | [BLB H7225](https://www.blueletterbible.org/lexicon/h7225/kjv/wlc/0-1/) has a lexical outline, source-specific counts, and linked passages |
| `G3056 occurrences`, `logos meaning` | Read lexical meaning and usage in context | `/strongs/g3056`, with occurrence list | [BibleHub G3056](https://biblehub.com/greek/3056.htm) and [BLB G3056](https://www.blueletterbible.org/lexicon/g3056/lsb/mgnt/) present lexical/concordance material; counts differ by named corpus/counting method |
| `Psalm 23 study`, `Psalm 23 Matthew Henry` | Study a familiar short passage more deeply | Chapter plus a separately reviewed `/study/psalm-23` guide | [BibleHub Matthew Henry on Psalm 23](https://biblehub.com/commentaries/mhcw/psalms/23.htm) is a specific commentator/chapter destination |
| `Bible reading plans`, `John reading plan` | Choose a schedule, see its readings, and start | `/plans` and `/plans/seven-days-in-john` | [BibleGateway reading plans](https://www.biblegateway.com/reading-plans/) and [BibleProject reading plans](https://bibleproject.com/reading-plans/) show established plan discovery intent |

Prioritize intent with a direct v1 answer: chapter reading/study; identified Greek/Hebrew words; a small public plan library. Broad topics, people, events, and ancient-place entities require the Phase 2 content work and are not a v1 page-generation shortcut.

## 2. Small live competitor sample

All observations below were checked on 6 December 2026. They describe inspected pages, not exhaustive product audits, rankings, speed benchmarks, or feature absences. HTTP metadata was extracted into `evidence/competitor-metadata.json`; copyrighted competing translation text is not part of this deliverable.

- **Blue Letter Bible:** John 1 has full KJV text and explicit interlinear, cross-reference, commentary, dictionary, and navigation tools. Its H7225 page distinguishes the selected translation/corpus, lexical material, and concordance. Its chapter URL with an internal suffix declares a cleaner canonical. Scholion should preserve that study depth while making tools easier to use in the approved reader. [Chapter](https://www.blueletterbible.org/kjv/jhn/1/1/), [H7225](https://www.blueletterbible.org/lexicon/h7225/kjv/wlc/0-1/)
- **BibleHub:** John 1:1 interlinear places Strong's numbers, original script, transliteration, glosses, and morphology together and links to the whole chapter. G3056 includes several named lexical resources and concordance links. Scholion's opportunity is an intelligible connection from a reading word to a source-labeled entry and occurrences; an interlinear alone is already common. [Interlinear](https://biblehub.com/interlinear/john/1-1.htm), [Greek entry](https://biblehub.com/greek/3056.htm)
- **BibleGateway:** The sampled John 1 KJV page identifies chapter/translation prominently and includes full text, audio, print, settings, and parallel controls. A query-string URL can be canonical in practice; Scholion chooses stable path URLs for its own simpler data model. [Sample](https://www.biblegateway.com/passage/?search=John%201&version=KJV)
- **Simply My Bible:** Its John 1 KJV response has a chapter-specific title, excerpt description, self-canonical URL, full Scripture in initial HTML, and library/study navigation. Notes, highlights, bookmarks, and reading-plan labels occur in the inspected HTML. This research does not support claims that it lacks those features or all visuals; the prior live product review also found comparison and a verse-linked Ark viewer. Scholion must earn its distinction through original languages, sourced commentary/cross-references, and passage-level curation. [Sample](https://simplymybible.com/read/kjv/john/1)

Do not copy competitors' definitions, commentary collections, imagery, editorial synopses, or tagged texts without a separately verified license. Our v1 source manifest remains the content authority.

## 3. Durable URL and page-family contract

Use lowercase URLs, hyphenated multiword slugs, no trailing slash except the origin, and one HTTPS host. The implementation owner has accepted these base routes:

```text
/
/bible
/bible/{translation}                    bsb | web | kjv
/bible/{translation}/{book}
/bible/{translation}/{book}/{chapter}   e.g. /bible/bsb/john/1
/strongs
/strongs/{id}                          e.g. /strongs/g3056, /strongs/h7225
/plans
/plans/{slug}                         reviewed public plan definitions
/study/{slug}                         explicitly curated guides only
/explore                              v1 visual discovery; no entity explosion
/credits
```

Use `/bible/web/psalms/23` as the canonical Psalm 23 path. Accept common input aliases such as `psalm`, `jn`, `1co`, uppercase IDs, and zero-padded chapter numbers in reference parsing; normalize navigational URLs through one redirect to the valid canonical path. Keep the valid edition and reference. Invalid books, chapters, words, and unknown public-plan slugs return a real 404 rather than a blank success page or a homepage redirect.

Verse sharing uses `/bible/bsb/john/3#v16`. A fragment identifies a position in an existing chapter; it does not load a different document. Do not generate isolated pages for all 31,102 verses × three translations. A later exceptional verse study belongs in `/study/{slug}` only after it has genuinely distinct editorial value.

Add a language/index navigation layer under `/strongs` if needed to keep all eligible entries reachable: `/strongs/greek`, `/strongs/hebrew`, and bounded path pagination are valid supporting hubs. Those are navigation pages, not word-meaning targets. Paginated directories have their own content and self-canonical URLs; do not canonicalize every directory page to page one.

Public Strong's IDs retain meaningful extended-source suffixes when the data distinguishes entries. Do not silently merge homonyms or different corpora simply to shorten a URL. A plain classical Strong's entry may visibly group its documented extended entries; its totals must explain that grouping.

## 4. Canonical, indexing, and parameter rules

**Three English Bible editions are separate content.** Each complete BSB, WEB, and KJV chapter is self-canonical; do not canonicalize them all to BSB. BSB is the default navigation choice, not a canonical replacement for another translation. Link editions explicitly. They are all English and are not three language/region alternatives, so do not assign invented `hreflang` codes to translations. [Google canonical guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [localized-version guidance](https://developers.google.com/search/docs/specialty/international/localized-versions)

**Presentation state does not create a page family.** Theme, typeface, text size, verse-per-line, compare columns, selected word, and open tool tabs use local settings, fragments, or a bounded query parameter where needed. The chapter remains the canonical document. Canonicalize equivalent presentation/query variants to the clean chapter URL, exclude variants from sitemaps, and always generate internal discovery links to the clean path. Prefer a redirect when a parameter is entirely redundant; preserve a shareable tool state without creating an index target. Do not use `noindex` merely as a substitute for canonicalization of equivalent chapter presentations.

**Search, personal state, and plan imports are different.** `/search` and its arbitrary queries are `noindex,follow`; local notebooks, bookmarks, progress, and imported custom plans are not published index targets. A portable custom-plan share/import view remains `noindex` until deliberately reviewed and promoted to a stable public plan definition. Never serialize private note text or personal progress into metadata, JSON-LD, sitemaps, or share previews. `noindex` is an indexing instruction, not access control. Keep a page crawlable if relying on a robots meta/header instruction: a robots.txt block can prevent crawlers from seeing that instruction. [Robots specifications](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag)

**Preview is globally excluded.** Every local, preview, and staging response should carry `X-Robots-Tag: noindex, nofollow` (and consistent HTML metadata). Production indexing is a deliberate release setting, enabled only after Corey's production approval. Keep preview URLs out of production sitemaps. Do not depend on a secret preview URL for privacy.

A `/study/psalm-23` guide can be self-canonical alongside `/bible/bsb/psalms/23` only if it contains a reviewed teaching structure, passage-specific observations and sources, and useful tools beyond the chapter template. A thin guide that merely repeats the passage is not a second index target: redirect it to the chapter or keep the draft unpublished.

## 5. Content and indexability gates

Evaluate **servable**, **publishable**, and **indexable** separately. A valid reader can work before a page is approved for discovery. Every rejected index candidate should have a machine-readable reason in an SEO build report. The thresholds below are Scholion's release rules, not claimed Google ranking formulas or mandatory word counts.

Global hard gates:

1. Exact source URL, attribution, license, fetch date, and SHA-256 for every imported content dependency; no denied/noncommercial source. No copyrighted translation text in code, fixtures, pages, or index.
2. Valid canonical reference/ID, no dangling internal targets, real status codes, no empty success documents.
3. Main visible content, title, canonical, robots, breadcrumbs, source credits, and discovery links are in the initial server-rendered HTML. WASM may enhance search and interactions but must not be the sole source of indexable study content. [JavaScript SEO guidance](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
4. Zero placeholder, fabricated, randomly attached, or mislabeled source content. The same content and access are presented to readers and crawlers.
5. Production indexing flag and the relevant rollout allowlist are enabled; the page passes its family gate.

Family gates:

| Family | Necessary real content before indexing | Additional constraints |
|---|---|---|
| Chapter | Verified complete chapter text or explicitly mapped versification; at least one real MHC section and one valid cross-reference group in initial HTML; visible source credits; chapter/book/edition navigation | Original-language and interlinear claims require verified tokens/alignments. Missing mappings must be disclosed, never guessed. Relevant visual assets must show provenance and curated relation; do not force art or place markers onto passages with no justified match. |
| Strong's | Stable source-backed ID, original lemma/script, actual lexical gloss/definition, source identity, at least one verified occurrence, exact computed token/verse totals for the named corpus, server-rendered occurrence examples and chapter links | Keep token count distinct from distinct-verse count. A zero-occurrence or unresolved entry may remain a lookup view but is not in the launch sitemap. Show transliteration/morphology only when source data exists. |
| Public plan | A reviewed stable definition, explicit range list for every day, correct duration/pace explanation, valid passage links, preview and working start/import action | Dates and private completion are client state. Do not create index pages for every start-date/pace permutation. |
| Curated study | A human-approved passage-specific outline/observations, named sources with boundaries between editorial notes and historical commentary, valid chapter/word links, visible author/reviewer provenance | A visual is required only if the page promises one. A generic stock introduction or automatic paraphrase of Scripture does not pass. No bulk generation of theological claims. |
| Book/edition/directory hub | Useful labeled catalog, valid child links, clear scope/edition/source information | No empty category pages or keyword clouds. All eligible items must be reachable across the full directory, not just a featured sample. |

Known actual-source issues belong in gate inputs: MHC's four empty verse positions are logged; some first-range entries contain original prefaces; cross-reference `3John.1.15` mappings to the KJV grid are explicit. The page must show a relevant section or clear source limitation, not count a preface as an invented passage explanation. The chapter-level gates do not require commentary on every individual verse.

Visual curation is a value layer, not a quota. Art must match an intentional passage range and carry artist, title/date where verified, source record, license, and credit. A schematic/approximate place needs that label. Link directly related art/map panels from the passage; leave unrelated assets out. Do not claim that every chapter has direct historical cartography or a depiction of its scene.

## 6. Page composition and metadata

The chapter is the primary answer page for read + study intent. Structure its initial HTML in this order:

1. Breadcrumbs; one clear H1 with book/chapter and a visible edition label.
2. Full readable passage, stable verse IDs, clear section boundaries from licensed source data.
3. A compact study summary/table of contents linking to real on-page sections.
4. Source-backed original-language access and links to word entries; a readable interlinear only where alignments pass.
5. An attributed, passage-relevant MHC excerpt with server-rendered expansion content or a usable full-text section; cross-references with context excerpts and actual target links.
6. Curated places/art when applicable, accessible captions/credits, and related plans/guides.
7. Previous/next chapter, book index, alternate editions, credits.

A hidden JSON blob or client-only tab is not a substitute for meaningful initial study content. Native `<details>` can keep the reader quiet while retaining useful attributed text in the HTML. Do not dump an entire MHC volume preface into the default reading pane merely to increase the word count.

Titles and descriptions are generated from capabilities actually available on the page. Base chapter title: `{Book} {chapter} ({Edition}): Text & Study Tools | Scholion Bible`. Add `Commentary`, `Hebrew`, or `Greek` for reviewed high-interest examples where those sections exist; do not repeat all feature keywords in every title. The H1 can remain the simple reference. Descriptions summarize the real passage tools and edition. Avoid fake certainty, invented scholarly consensus, or an AI-produced interpretation inserted only for keywords. Google may choose its own title/snippet; character targets are editorial conveniences, not a guaranteed display limit. [Title guidance](https://developers.google.com/search/docs/appearance/title-link), [snippet guidance](https://developers.google.com/search/docs/appearance/snippet)

Eight concrete title/H1/description examples are in `metadata-examples.json`. These are candidate routes using real passages/IDs and the planned public plan; they are not assertions that each corresponding guide has already passed review. Each example lists its required capabilities.

## 7. Structured data that matches the visible page

Use JSON-LD in server output, generated from the same content record as the UI:

- `WebSite` on the home page for the actual site name/URL. An `Organization`/publisher identity only with truthful displayed identity; do not imply museums, STEPBible, CrossWire, or Bible publishers endorse Scholion.
- `WebPage` for the chapter and other app pages; `CollectionPage`/`ItemList` for genuine catalogs.
- `BreadcrumbList` reflecting a useful visible path, with names, sequential positions, and canonical targets. [Google breadcrumb documentation](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb)
- `DefinedTerm` as the Strong's page's `mainEntity`: original lemma/name, `termCode`, visible source definition, and `inDefinedTermSet`. This is semantic markup, not a promise of a supported Google lexicon rich result. [Schema.org DefinedTerm](https://schema.org/DefinedTerm)
- A curated guide may use `Article` only if it is actually an authored article with displayed author/reviewer and truthful publication/modification dates. The reader itself is not automatically an Article. A plan can be a visible `CreativeWork`/`ItemList`; do not mislabel it as a Course or HowTo merely to chase a result feature.
- `ImageObject` only for actual visible curated artwork and known creator/license/credit/source data. Keep the asset's license distinct from the MIT code license.

No fabricated reviews/ratings, no unsupported eligibility claims, and no structured data for content absent from the page. Correct markup does not guarantee a rich result. [General structured-data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)

Do not build a FAQ rich-result tactic: Google's current changelog says that feature stopped appearing on 7 May 2026, and the old documentation now redirects. Useful reader questions can still be ordinary content. Do not promise a sitelinks search box from `SearchAction`; its old documentation is also retired. [Current Google documentation updates](https://developers.google.com/search/updates)

## 8. Internal-link graph and crawl access

Make the study relationship itself the link graph, with real `<a href>` links and concise descriptive text. A button that only opens a JavaScript drawer is not the only discovery path to a word or commentary section. [Google link guidance](https://developers.google.com/search/docs/crawling-indexing/links-crawlable)

```text
Home → Bible hub → default-edition book hub → chapters
                   ↘ other-edition hubs → corresponding book/chapter
Chapters ↔ previous/next chapter
Chapters → source-backed Strong's entries → occurrence chapter anchors
Chapters → cross-reference chapter anchors
Chapters ↔ reviewed study guides ↔ relevant public plans
Plans → every reading's chapter/range
Home → Strong's hub → complete navigable language/ID directories → entries
Home → Plans hub → approved public plans
Home → Explore → curated passage destinations
All content families → credits/source records
```

Book hubs list every chapter; chapter navigation does not depend on search. A Strong's directory must cover every indexable entry through bounded pagination or sections; a search box plus ten featured entries would leave the rest dependent on incidental discovery. Preserve all occurrences in the data, with an accessible paginated/filterable UI when a word is too frequent to render in full. The base word page contains the definition, accurate totals, and useful initial examples; filter/sort variants remain one entry's presentation, not many keyword pages.

Select related links because of actual shared lemmas, explicit cross-reference edges, plan membership, or reviewed curation. For example, imported Genesis 1:1 → John 1:1–3 is a real cross-reference edge; it does not assert that Hebrew `reshit` and Greek `logos` are equivalent words. Do not add arbitrary high-volume words to unrelated chapters.

Automate an HTML graph audit from the published route registry: every indexable content URL has an inbound internal link, no canonical content targets redirect/404/noindex unexpectedly, and edition/next/previous/reference links resolve. Sitemap presence alone is not the navigation graph.

## 9. Sitemaps and release waves

Produce one root sitemap index with child sitemaps separated by family: `chapters-bsb`, `chapters-web`, `chapters-kjv`, `strongs-hebrew`, `strongs-greek`, `plans-study`, and `site-hubs`. The exact child filenames can follow Next.js conventions, but do not change the content URL contract. Include only absolute canonical URLs whose final index gate passes, with no fragment, query-state duplicate, redirect, error, search page, imported personal plan, or preview host.

A sitemap file is limited to 50,000 URLs or 50 MB uncompressed; shard large families deterministically below both limits. Accurate `lastmod` comes from a meaningful source/curation/content change, not every build time or visit. Omit `priority` and `changefreq` rather than treating them as ranking controls. [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

**Wave 0: reviewable build.** Implement all v1 content routes and produce the SEO eligibility report. All previews remain noindex. Validate representative chapter/word/plan/guide pages with JavaScript disabled and static HTTP checks, including John 1, Genesis 1, Psalm 23, G3056, H7225, a long chapter, a short chapter, a logged versification case, and an invalid reference. Corey's review precedes production publishing and indexing.

**Wave 1: controlled production discovery.** After approval, index the hub pages, an explicitly selected group of complete chapter clusters, source-rich word entries used in those clusters, and the reviewed public plans/guides. A pilot allowlist is an engineering/review control, not a claim that Google requires a fixed batch size. Keep the rest usable and labeled accurately; any intentionally excluded candidates stay out of the sitemap. If all 3,567 translation/chapter pages meet the release requirements, an approved full chapter rollout is also reasonable—do not hold useful pages back solely for an arbitrary schedule.

**Wave 2: complete v1 library.** Expand the allowlist to every passing chapter and occurrence-backed lexicon entry after sampling exposes no template/data defects. Compare eligible versus sitemap-listed sets exactly. The potential reader inventory is 1,189 × 3 = **3,567 chapter documents**; the Strong's count must come from actual imported IDs/coverage, not a number copied from a competitor. Keep ineligible entries in the report with reasons.

**Wave 3: Phase 2 entities.** Only after sourced entity records, reference reconciliation, chronology/theology decisions, and editorial review exist should people, places, events, timelines, topics, or art-gallery pages become separate index families. Existing maps/art panels do not automatically justify thousands of place/person/event pages. Groups and church-plan sharing remain Phase 3 product scope.

## 10. Validation, monitoring, and review gates

Build an `seo-audit.json` with the production canonical origin, source-pack version, route-family counts, full eligible route set/hash, skipped IDs/reasons, noindex/canonical decisions, content capability flags, orphan links, invalid targets, duplicate titles, and schema errors. Fail CI for missing licenses, invalid references, accidental production indexability in preview, or sitemap/eligible-route divergence. Test the *response HTML*, not only React state or a computed style.

Pre-release checks:

- HTTP 200 for valid candidates, correct redirects for aliases, real 404 for invalid references.
- One expected canonical, one descriptive title/H1, expected robots behavior, correct edition text and verse IDs in initial HTML.
- Non-placeholder sourced commentary/xrefs/lexicon content present according to capabilities; no false `interlinear`, art, or complete-occurrences claims.
- Public plan preview contains every range and matches the engine's day list; private progress/notes never appear server-side.
- Crawl graph reaches every eligible page; complete sitemap coverage for the selected release set; no alternate-host or state URLs.
- JSON-LD parses, describes visible content, and passes relevant validators. Use Google's Rich Results Test for supported features such as breadcrumbs; use Schema.org's validator for semantic types without a Google-specific feature.
- Mobile reader remains usable with long original-language text, no JavaScript, WASM disabled, and images unavailable. Defer the heavyweight commentary/art/map payloads without removing useful server content. Record bundle and data-pack sizes.

Use the published Core Web Vitals experience targets as performance goals: LCP within 2.5 seconds, INP below 200 ms, CLS below 0.1. Local lab measurements before launch are not the same as real-user field data; monitor the latter when sufficient data exists. [Google Core Web Vitals guidance](https://developers.google.com/search/docs/appearance/core-web-vitals)

After production approval, Corey (or an authorized owner) verifies the Search Console domain property and submits the sitemap index. This research performs no account/DNS changes. For each release wave, inspect a small sample from each family and compare declared versus Google-selected canonical, rendered content, crawl/index status, sitemap detection, and mobile experience. Use Page Indexing and Performance reports; search appearance and AI-related reporting may vary with currently available account/report features. [Search Console getting started](https://developers.google.com/search/docs/monitor-debug/search-console-start)

Suggested review cadence is a launch check, a weekly check during the first month, and a monthly review thereafter; this is an operating recommendation. Track:

- eligible, submitted, indexed, discovered/crawled-not-indexed, duplicate/canonical, and error counts by family;
- actual impressions/clicks/CTR for chapter, lexicon, plan, and guide query groups, distinguishing branded from nonbranded searches;
- source-data fixes, broken-reference rate, and reader actions such as opening a word or starting a plan, using privacy-respecting analytics without private note text or a public visitor counter;
- performance changes by route family and content pack release.

Investigate clusters of exclusion, wrong canonicals, weak snippets, or poor engagement before generating another family. Fix thin/misleading pages, improve content/navigation, or leave them unindexed. Neither sitemap submission nor passing these checks guarantees indexing or rankings. There is no honest traffic target until real baseline data exists.
