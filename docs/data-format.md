# Web data format v1

The per-chapter files keep original source records reproducible while avoiding hundreds of megabytes of repeated field labels in the browser. No English translation text is rebuilt from alignment segments: the reader always renders the verified translation text.

Each `language/{book}/{chapter}.json` verse contains token tuples in publisher English order:

| Index | Field |
| --- | --- |
| 0 | Publisher English-order identifier |
| 1 | Source-language order (number; may be fractional) |
| 2 | Original-language word |
| 3 | Transliteration |
| 4 | Morphology code |
| 5 | Numeric lexical IDs, including documented STEP extensions |
| 6 | English display segment |
| 7–8 | Verified start/end offsets into the BSB verse, or null when unmatched |
| 9 | Verified extended STEP lexical IDs; empty when ambiguous/missing |
| 10 | Publisher-supplied English words |
| 11 | Alignment-gap label, or null for an exact form/number join |
| 12 | Source language |
| 13 | Source footnote, if any |

Morphology labels are held once in `language/morphology.json` under `{language}:{code}`. A stable token key combines the canonical verse reference and publisher identifier. Source-order interlinear views sort on tuple index 1. Unmatched English segments remain available in the interlinear; they are never assigned invented offsets or lexical disambiguations.

Source archives, versions and hashes are pinned separately. Regeneration preserves source references and explicit versification mappings. BSB omissions are empty verse positions with source notes, not missing downloads. WEB wording is preserved while its Romans doxology is aligned to the common verse grid with original source references retained.

`crossrefs/{book}/{chapter}.json` groups ranges under the source verse number. Each tuple is `[startBookNumber, startChapter, startVerse, endBookNumber, endChapter, endVerse, votes]`; book numbers are 1–66. Five 3 John 1:15 source references are explicitly mapped to the common grid's 1:14 and retained in the provenance report.

`lexicon/greek.json` and `lexicon/hebrew.json` group authentic STEP entries by numeric ID. Each group includes the original extended entries, actual Berean token and distinct-verse counts, and canonical-order reference strings. Numeric IDs include documented STEP extensions; an unused lexical group has zero occurrences, not an invented occurrence. The compact index supports the directory; Greek/Hebrew packs avoid thousands of tiny offline downloads.

`canon.json` contains canonical book information and actual verse counts for every chapter. `catalog.json` records a content revision, per-file sizes and SHA-256 hashes, derived counts, and source credits. The public `/data/` directory is an ignored, reproducible mirror of the validated collection. Every production build runs the license gate before and after preparing it. Unrecognized previous generated files are moved into the ignored recovery directory, never silently shipped.

## Pipeline commands

```sh
cargo xtask fetch
cargo xtask import translations /path/to/prepared-source-pack
cargo xtask import language /path/to/prepared-source-pack
cargo xtask import lexicon /path/to/prepared-source-pack
cargo xtask import crossrefs /path/to/prepared-study-pack
cargo xtask import commentary /path/to/prepared-study-pack
cargo xtask import places /path/to/prepared-visual-pack
cargo xtask import art /path/to/prepared-visual-pack
cargo xtask pack
cargo xtask native-pack .data-cache/native/scholion-v1.sqlite
```

The original-format importers in `scripts/importers/` accept portable source roots. Public-domain Scripture files and the STEP commit are pinned in `data/sources.lock.json`; source metadata and explicit normalization gaps are retained under `data/provenance/` and `data/reports/`. Raw archives, source staging directories and native binary outputs stay outside Git. Native OSM-derived place data is generated in a separate ODbL companion database.
