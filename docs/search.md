# Local search

Verse search runs against the shipped translation corpus. The Rust engine normalizes text once, scans English within verse boundaries, and uses postings for numeric/extended lexical IDs and exact verified lemmas. Results remain in canonical order. The selected translation supplies the displayed text; lexical annotations come from the Berean translation tables and exact STEP joins on the common grid.

| Query | Meaning |
| --- | --- |
| `light` | Whole word, case insensitive |
| `light*` | Explicit word prefix |
| `"in the beginning"` | Exact normalized phrase within a verse |
| `love -world` | Include love, exclude world |
| `love book:john` | Scope to John |
| `G3056` or `g03056` | Numeric lexical ID, normalized |
| `H7225` | Hebrew numeric lexical ID |
| `lemma:λόγος` | Exact source lemma, with accents/final sigma normalized |

Book/testament filters, offset and a bounded page size are independent options. The engine rejects unknown scopes, excessive queries and incomplete quotation marks. Source-reference metadata is preserved when a translation uses a different verse grid. Empty modern-text positions are not filled with another translation.

G3056 has 331 publisher-token occurrences in 318 distinct Berean-alignment verses. Exact lemma joins cover 330 of those tokens in 317 verses; the remaining source join is explicitly unresolved. These counts describe this corpus, not every manuscript or dictionary tradition.

Run the actual-corpus native benchmark with:

```sh
cargo run --release --package bible-core --example search_benchmark
```

Measured results are in `data/reports/search-native-benchmark.json`. They identify the native Mac environment and are not presented as browser/WASM measurements. Initial corpus parsing and normalization is measured separately from warm queries. Commentary full-text search is outside v1.
