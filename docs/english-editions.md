# English edition catalog

Issue #93 expands Scholion from BSB, WEB, and KJV to **72 verified English source editions**. Corey selected all compatible English editions first, then authorized publication in the Codex conversation on 7 December 2026. BSB remains the default.

This is a catalog of verified redistributable sources, not a claim that every English translation worldwide is available. It includes complete Bibles, New Testaments, Hebrew Bible editions, partial translation resources, Catholic editions, and editions with additional books. The picker and edition pages show the actual available books and chapters. Closely related editions retain distinct names and source notices. The CrossWire NHEB sources are explicitly labeled as the 2009 source edition; they are not represented as the current 2026 publication.

## Sources and reproduction

- The eBible.org [English publication catalog](https://ebible.org/Scriptures/copyright.php) supplies 44 additions under public-domain, CC BY, CC BY-SA, or CC BY-ND notices. Each named edition uses its published contents list. Appendices and study booklets are not silently treated as Bible books.
- The [CrossWire English Bible modules](https://www.crosswire.org/sword/modules/ModDisp.jsp?modType=Bibles) supply 22 additional editions with explicit public-domain or CC BY-SA notices. The importer preserves edition version, module notice, headings, and footnotes.
- The [Berean downloads](https://berean.bible/downloads.htm) supply the Berean Literal Bible early draft under the [Berean public-domain dedication](https://berean.bible/terms.htm). Its draft status is visible and its pages remain noindex.
- The [unfoldingWord Literal Text](https://git.door43.org/unfoldingWord/en_ult/src/tag/v92) and [Simplified Text](https://git.door43.org/unfoldingWord/en_ust/src/tag/v92) use immutable v92 commit archives. Those releases contain 61 books. The original trademarked names and license notices are retained; these are draft translation resources, not advertised as completed 66-book releases.

Pinned download URLs, SHA-256 values, exact edition selection, and license URLs live in `scripts/importers/english-sources.json`. The source manifest independently hashes every shipped file. Publisher notices and conversion notes ship in `data/packs/editions/`; the catalog lives in `data/packs/editions.json`. Every text keeps its own data license, separate from the MIT application.

```sh
python3 -m venv .venv-importers
.venv-importers/bin/python -m pip install --require-hashes -r scripts/importers/requirements.txt
.venv-importers/bin/python scripts/importers/english.py
npm run data:prepare
```

Downloads default to the ignored `data/raw/english` cache. Changed upstream bytes fail rather than updating a pin silently. Re-running against identical archives produces identical source packs and receipts.

## Numbering, studies, and personal data

Source verse bridges, lettered labels, repeated source sections, headings, and translator notes are preserved. Known 3 John/Revelation boundaries and the alternate Romans doxology are explicitly mapped where applicable, with the original references recorded. Wording is never filled from another translation. Missing canonical positions remain labeled source gaps.

Editions whose published coordinates fit the common grid support verse-aligned study. English tap-a-word alignment remains BSB-only; a new English text does not inherit invented word alignments. Other editions retain their source coordinates, offer edition-specific notes and highlights, and do not display falsely aligned cross-references, commentary, or comparisons. Additional books use their own coordinates. Backups and library links retain source anchors and edition scope.

God’s Living Word is CC BY-ND 4.0. It is shipped through format conversion only: no renumbering or wording adaptation. The importer compares ordered wording/coordinate hashes, and the license gate requires matching receipts and an explicit format-only processing declaration. The [CC BY-ND deed](https://creativecommons.org/licenses/by-nd/4.0/) permits commercial redistribution and distinguishes format changes from adaptations. Its source notice ships with the text.

Offline downloads include each selected edition’s chapter files, search corpus, and publisher notice. Shared lexical annotations are downloaded once. Source-numbered editions use the browser search engine; compatible canonical editions can use the Rust/WASM engine. The reader fetches a comparison only when selected. Server book packs are gzip-compressed separately from browser assets to keep function bundles below hosting limits.

## Indexing and publication limits

Only real published chapters receive routes. A small set of added chapter pages is prerendered; the long tail renders on first request. Draft editions, passages without aligned study context, and identical chapter wording across related editions remain noindex. Edition hubs describe coverage and licensing. The generated SEO eligibility report records the release’s exact counts and exclusions.

Restricted copyrighted editions, non-commercial editions, and grants limited to another distributor are withheld. That includes the CrossWire AKJV module despite public-domain claims about other AKJV sources. CrossWire Living Oracles lacks an explicit distribution license; the RLT module’s generic GPL declaration needs a more complete source/notice review. These are not treated as cleared sources. NET, ESV, NIV, NASB, NLT, and similar publisher-controlled editions are not bundled without suitable direct rights. No publisher outreach or paid license has been initiated.

Native Mac/iOS shells and their extended data format remain later work in #57. The existing SQLite export still targets the original common-grid editions; it is not claimed to export this expanded catalog.
