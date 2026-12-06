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
