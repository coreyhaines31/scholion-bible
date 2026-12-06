# Scholion native SQLite pack v1

Original MIT-licensed Python stdlib code. SQLite outputs are generated data artifacts with separately attributed source licenses, not MIT-licensed Bible data. No network call is made by the builder.

## Build from the committed application data

The script can be copied unchanged into the repository as `scripts/build_native_pack.py`:

```sh
python3 scripts/build_native_pack.py \
  --web-pack-root data/packs \
  --output .data-cache/native/scholion-v1.sqlite
```

`--web-pack-root` is portable and resolved from the caller's working directory. Its sibling `data/sources.json`, source lock, provenance snapshots, and reports are retained in the database. `catalog.json` and `canon.json`, when present, are embedded as pack metadata. The builder validates allowlisted source licenses, checks registered hashes for consumed files, and records a SHA-256 for every consumed input. It refuses to replace an existing output without `--force`.

Alternative frozen research-pack inputs are supported without a repository dependency:

```sh
python3 build_native_pack.py \
  --scripture-root /path/to/scholion-scripture-sources \
  --study-root /path/to/scholion-study-sources \
  --visual-root /path/to/scholion-visual-sources \
  --output /path/to/generated/scholion-v1.sqlite
```

The actual aligned corpus is the 443,626 BSB publisher tokens, enriched with the exact STEP joins present in the selected input pack. Raw STEP variant token archives are not duplicated in the database. Lemma postings cover the 429,656 exact joins with resolving entries; missing/ambiguous joins remain explicit gaps. No lexical identity or English offset is guessed.

## License separation

The collection has two database files:

- `scholion-v1.sqlite`: translations, canonical reference keys, aligned tokens, lexicons, cross-references, MHC, 1,322 CC BY places, and art/map metadata.
- `places-odbl.sqlite`: 20 OSM-derived place records under ODbL 1.0, with the source's CC BY attribution retained. The main database records its logical filename and exact SHA-256 under `external_companions`.

The combined collection has 1,342 place records and 8,742 place/verse associations. Keep the ODbL file independently labeled and distributable; do not merge its coordinates into the main database. `--osm-output` can select a different physical output path, but the collection's logical companion name stays `places-odbl.sqlite`.

Every table carrying source content includes a source ID or links to a source-bearing row. `sources` retains attribution, license, URL, source hash, and full source metadata. `source_manifests` embeds the canonical JSON manifest plus its canonical JSON SHA-256; exact original manifest file hashes are in metadata `input_files`. Token `source_ids_json` distinguishes public-domain Berean material and actual STEP-derived lexical enrichment. `source_reports` preserves known omissions, alignment gaps, and versification notes. Historical commentary remains the source edition's interpretation and wording.

Artwork and basemap bytes remain self-hosted assets; the native pack includes source, credit, license, checksum, dimensions, passage mappings, projection, and asset-path metadata. The embedded web catalog provides their download/cache metadata. Source manifests and metadata contain hashes and URLs, not raw archive bytes.

## Schema and queries

`PRAGMA application_id` is `0x5343484C` (SCHL), `user_version` is 1, and page size is fixed at 4096. The canonical `verse_keys.id` follows book/chapter/verse order on the 31,102-position KJV grid. Empty modern-text positions remain empty text rows with source metadata; they are never filled from another translation.

The core tables are:

- `books`, `chapters`, `verse_keys`, `translations`, `verse_text`, with convenient `chapter_text` view.
- `tokens`, preserving REAL/fractional source order, source-word text, morphology, verified English ranges, payload JSON and provenance.
- `lexical_groups`, `lexical_entries`, `morphology`, `token_lexical_ids`, `lemma_postings`.
- `cross_references` with target start/end verse IDs and original signed votes.
- `commentary_chapters` with introductions, and `commentary_sections` with full plain text plus paragraph/headings arrays and explicit ranges.
- `places`, `place_references`, `artwork`, `artwork_passages`, `maps`.

Examples:

```sql
SELECT verse, text
FROM chapter_text
WHERE translation_id='BSB' AND book='john' AND chapter=1
ORDER BY verse;

SELECT t.*
FROM token_lexical_ids p JOIN tokens t ON t.id=p.token_id
WHERE p.lexical_id='G3056' AND p.kind='numeric' AND p.corpus='bsb'
ORDER BY t.verse_id, t.english_order;

SELECT t.*
FROM lemma_postings p JOIN tokens t ON t.id=p.token_id
WHERE p.normalized_lemma='λογοσ' AND p.corpus='bsb'
ORDER BY t.verse_id, t.english_order;

SELECT title, paragraphs_json, source_id
FROM commentary_sections
WHERE book_id=43 AND chapter=3 AND start_verse<=16 AND end_verse>=16;

SELECT p.*
FROM place_references r JOIN places p ON p.id=r.place_id
WHERE r.book_id=43 AND r.chapter=3;
```

Lemma normalization is Unicode NFD, removal of combining marks, and case folding, so the Greek final sigma is normalized to σ. Numeric lexical groups include STEP extensions and preserve exact disambiguated IDs separately. G3056 has 331 publisher-token occurrences; 330 have a resolving exact lemma join. Do not label a partial exact-join count as the full corpus's word count.

## Verify and reproduce

```sh
python3 verify_native_pack.py --database /path/to/scholion-v1.sqlite

python3 build_native_pack.py --web-pack-root data/packs --output /path/to/build-a/scholion-v1.sqlite
python3 build_native_pack.py --web-pack-root data/packs --output /path/to/build-b/scholion-v1.sqlite
python3 verify_native_pack.py --database /path/to/build-a/scholion-v1.sqlite \
  --compare-database /path/to/build-b/scholion-v1.sqlite
```

The build runs SQLite integrity and foreign-key checks; expected complete source counts; Genesis 1:1, Psalm 23, John 1:1, John 3:16 lookups; all emitted English text ranges; preservation of fractional order; Strong/lemma lookups; and negative vote preservation. The separate verifier additionally checks index query plans and the companion hash.

Determinism uses fixed schema/metadata/order/page size, sorted JSON, no build timestamps or random IDs in the database, one transaction, and a final VACUUM. Use the same recorded SQLite engine version for byte-for-byte comparison. Input snapshots are compared before the database hash: an input metadata revision is reported as changed input rather than incorrectly called nondeterminism. `*.report.json` and `*.verification.json` contain the counts, checks, hashes, and fixtures. Keep the large generated SQLite artifacts ignored; commit the small builder and documentation.
