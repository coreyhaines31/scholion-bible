# Scholion Bible / The reference mark

Corey selected **C** from the refined marginal-note directions on 6 December 2026. The original mark combines a short text block with a raised editorial asterisk: a reference to the explanatory note beside the text.

The active assets are in `apps/web/public/brand`. `scholion-bible-logo-kit.zip` contains outlined SVG wordmarks, standalone marks, transparent PNGs, a vector PDF, favicons, app icons, and usage/license notes. SVG wordmarks include shaped, kerned Crimson Pro outlines and require no font installation. This was built as code-native vector artwork; no Illustrator/Figma/Logo Package Express output is claimed.

Use ink `#282C30` on off-white `#FAFAF8`, or white on dark. Keep the mark in one solid ink, preserve proportions, and leave a quarter-mark width of clear space. Minimum standalone mark: 16px. Do not add gradients, shadows, or extra outline effects. The website places the wordmark on the left on wider screens, uses the standalone mark on smaller screens, and centers the passage controls at every reader width.

Rebuild only when deliberately updating the brand: create a local Python environment with `requirements.txt`, install librsvg, and run `python design/brand/build.py`. The script shapes letterforms with HarfBuzz, outlines them with fontTools, renders exports with librsvg, packages a stable ZIP, and updates source hashes. Then run `npm run data:prepare` and the license gate. These design tools are not required to build or deploy the application.

Original artwork: Corey Haines / Scholion Bible, CC BY 4.0. Wordmark letterforms: Crimson Pro, SIL OFL 1.1. See the shipped license records. Earlier concepts remain at `/brand-review` and `/brand-review/original` for design history; the main comparison identifies C as the selected direction.
