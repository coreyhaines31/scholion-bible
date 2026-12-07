# Colophon identity validation

Direction D, selected by Corey on 6 December 2026. Implementation: issue #89. Production review: issue #85.

## Identity and exports

The four-corner geometry has one source in `apps/web/src/lib/brand.ts`. `tools/brand/export.py` generates solid and reversed SVG marks, outlined wordmarks, transparent PNGs, a vector PDF, favicon SVG/ICO, PWA/Apple icons, and the downloadable ZIP. Crimson Pro and Instrument Sans outlines retain both OFL notices. The original artwork remains CC BY 4.0, separate from the MIT app code.

To regenerate, install `tools/brand/requirements.txt` in a Python virtual environment with `rsvg-convert` and `pdftoppm` available, then run `python tools/brand/export.py` and `npm run data:prepare`. The generator updates only the `scholion-brand` source and its hashes. `ASSETS.json` records source-font and output hashes. Fixed PDF and ZIP timestamps make a repeated export byte-identical.

Confirmed checks:

- A complete second export changed zero asset hashes, including the PDF and ZIP.
- The SVG wordmarks contain paths and no text, external fonts, or embedded images.
- Standalone marks and wordmark PNGs have transparency. The icon PNGs are opaque at 192/512/180 pixels; ICO contains 16/32/48/64-pixel images.
- Wordmark PNG and rendered PDF were inspected. Small favicon PNGs retain the four shapes and central cross.
- The source gate validates 35 sources and 7,398 files. Data pack: `v1/48a3ec34feaf6466`.

## Browser and image verification

Regular Chrome screenshots verified the actual reader in Light and Dark, the open navigation sidebar, the favicon, and the mark-only header at a 320 CSS-pixel viewport. Selecting 1 Thessalonians 1 through the book picker kept the compact passage and BSB controls separate and readable. Device emulation and DevTools were closed afterward.

The selected review page redirects correctly and uses the actual outlined wordmark and app-icon PNG. A query-bearing Next Image source initially caused a review-page error; serving this already-exported icon unoptimized resolved it. The final page and desktop/phone/icon applications were inspected after reloading. Its live-reader link for D points to the default reader. Older concepts remain archived.

The actual `/opengraph-image` response was downloaded and inspected at 1200 × 630. It uses the same outlined wordmark as the app. Versioned favicon and mask URLs refresh browser assets while the offline worker still matches the canonical asset pathname.

Lint, Next route generation and TypeScript, all 37 web tests, formatting, source validation, and data preparation exited 0. The PR's complete CI build is the release gate; production remains pending approval in #85.
