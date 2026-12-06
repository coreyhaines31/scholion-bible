# Browser core

`npm run wasm:build` builds the pinned Rust workspace for wasm32 and uses wasm-bindgen 0.2.130 to emit a self-hosted ES module. The compiler and binding generator are pinned; no third-party Bible API is called. Size results are in `data/reports/wasm-bundle.json` (606,899 raw bytes; 198,265 gzip bytes for the first build).

The web client loads the module only when an interactive tool needs it. Initialization is shared, version checked, and errors fall back to browser implementations. `NEXT_PUBLIC_REQUIRE_WASM=1` makes a failed initialization fatal during QA, so the fallback cannot hide a broken package. Scripture pages render their complete chapter on the server and do not require this module or JavaScript to read.

`npm run test:wasm` executes the actual generated module in Node V8 against the complete BSB search corpus. It checks references, phrases, exact source lemmas, Strong's postings, calendar schedules, share round trips, catch-up, and invalid input. Browser loading and the reader without JavaScript are also checked in the launch audit.
