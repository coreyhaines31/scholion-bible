# English catalog verification

7 December 2026, issue #93 / PR #94.

The first complete CI build passed at `eccc57c536a684569bba145b0a753204b762f734`: [push run](https://github.com/coreyhaines31/scholion-bible/actions/runs/47877745107), [PR run](https://github.com/coreyhaines31/scholion-bible/actions/runs/47878015739). The license gate checked 105 sources and 69,633 declared files. The compressed server audit compared 288 chapter samples with their source packs; the reader function trace measured 163,043,474 bytes against a 225 MiB budget. The generated registry contains 49,391 eligible pages from 89,322 candidates, excluding draft editions, unsupported study grids, and duplicate wording.

Local verification after the final source-note and offline changes passes 44 web tests, 14 importer tests, TypeScript, ESLint, formatting, and the existing 20 Rust tests/clippy checks. The importer and source gates retain independent upstream/file hashes. Catalog integrity checks visit every imported chapter and confirm coverage totals, unique anchors, and absence of alignment attributes in reading text.

## Browser observations

Real Chrome screenshots and interactions covered:

- YLT John 3 in Light and Dark, with searchable translation selection and readable source credits.
- DRA John 3, full-verse selection and rose highlighting, with edition-specific annotation scope.
- The 320px reader and picker, including `1 Thessalonians 1` with the long `TYN1530` abbreviation. Controls remain within the header.
- Added-edition English search and YLT `G3056` search, which returns the expected 318 verses.
- KJVCP Esther (Greek) 1:12a. The reading text, notes heading, and verse picker use the unique `12a` reference; the publisher’s alternate printed label remains available. The label stays attached to its first word.
- ASV Luke 17:36. The source gap remains explicit, and its translator footnote opens readably in the study pane without inserting another translation’s wording.
- ASV/BSB parallel reading loads the selected comparison rather than every edition. A reading-position jump observed during this check was corrected by preserving the visible verse across layout/data changes.

The word `love` initially triggered a fuzzy book-name jump; that was corrected and covered by regression assertions. Lettered/additional-book annotations round-trip through both backup formats. Offline update tests reuse an older saved file only when its byte length and SHA-256 match the current catalog; a changed file returns the controlled unavailable response.

Corey requested a pause in computer use during the last comparison check. The reading-position correction still needs its visual recheck when that pause ends. Hosted release verification is recorded separately with the release; the first CI pass above does not claim that later edits or a production deployment were already verified.
