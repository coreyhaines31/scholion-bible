# bible-rs code read

Read 6 December 2026 at revision `4f4294a9d76531fb24415c2babae2560344ba667` of [michaelshimeles/bible](https://github.com/michaelshimeles/bible/tree/4f4294a9d76531fb24415c2babae2560344ba667).

- `crates/core/src/model.rs`: flat verse text with byte ranges, chapter offsets, paragraph/poetry/heading marks and overlapping style spans. This is a useful rendering/performance reference; Scholion uses its own chapter/token model to keep source alignments and attribution explicit.
- `crates/core/src/search.rs`: normalizes per-verse text and searches within verse boundaries, with phrase terms, exclusions and scopes. Scholion will independently implement query behavior and benchmark its own corpus; upstream timings are not our measurements.
- `crates/core/src/reference.rs`: a useful reference-parser design. Scholion retains canonical book and verse validation independently.
- `crates/core/src/study.rs`: source includes notes, bookmarks, highlights, reading sessions and plans. Do not describe the competing app as lacking these.
- `crates/ffi/src/lib.rs`: UniFFI exposes coarse chapter/search/study operations through a thread-safe library wrapper. A later iOS shell can follow the boundary without importing UI assumptions into the core.
- `crates/web/src/lib.rs`: the current upstream already exposes a WASM reader, reference parser, plans and library methods. Scholion will use an independent web adapter.

No upstream implementation code was copied. Its MIT license permits reuse with the copyright and license notice preserved if code is borrowed later. The current app is an independent Cargo workspace and Next.js app; these notes are architectural observations, not an audit of every upstream feature.
