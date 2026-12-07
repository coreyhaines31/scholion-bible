# Fluid reading workspace

6 December 2026. Follow-up to the baseline audit in PR #73. Final application code: `50d834cd0d9d626c66a3b9c63c9bbf18a26d73c7`. Final local production preview build: `i4pia46nPrXJxsFtj501w`. The detailed reader regression used build `jL2VN6XKcm4Hx8WWFPA_U`; the final offline plan layout was checked on the final build.

## Interaction direction

Simply My Bible was clicked through directly in Safari. Its navigation/search reflow the reader, search remains available while following a result, and passage selection is anchored. Scholion uses those spatial principles with its own identity and source-backed study tools.

Books and search occupy a left column. Study occupies a right column with separate scrolling. Phones divide the viewport vertically. One tool pane is active at a time. Passage, reading-menu, and appearance controls use native nonmodal popovers without a scrim. First-use guidance is an inline, dismissible strip. On phones, choosing a chapter or sidebar destination dismisses book navigation; search remains available after following a result.

Plans, library, search, maps/art, daily content, and settings now share compact app typography and spacing. Plan sharing expands in the schedule card. Library backup controls sit behind a native disclosure. Generated plan previews scroll into view and receive keyboard focus.

## Direct browser observations

Real Safari screenshots were inspected at desktop (about 1,312 CSS pixels), tablet (about 859), and narrow layouts. Chrome for Testing subsequently became available and was used for direct responsive checks at 360 and 320 CSS pixels, plus the desktop layout. Light and Dark were inspected. These are desktop browser responsive checks, not physical iPhone tests.

- John 1 word study reflowed Scripture beside Greek entries. G3056 showed 331 tokens in 318 verses. Its occurrence action opened persistent search.
- Following Matthew 7:24 retained results online. Cmd+K returned focus to search. John 3:16 opened on the first Enter press after fixing a debounce-dependent reference jump.
- Book selection revealed chapters before navigating. The 320-pixel Dark reader displayed `1 Thess 1` without clipping or overlapping chevrons. The bottom chapter controls initially overflowed at this width; their repeat showed complete `Col 4` and `1 Thess 2` controls with no horizontal overflow.
- Notes saved, survived reload, and were archived. The note selector remained within its pane. Appearance swatches were readable in Dark; native selects exposed their dropdown affordances.
- BSB/KJV comparison stayed in the reading surface. Narrow-screen search kept its query and results while navigating and scrolling independently.
- A shared seven-day John plan previewed all readings and attachments, imported, and retained 1/7 progress after reload. Its chapter link and browser Back returned to the same progress. Inline sharing, Copy link, and Escape/focus return worked; the sharing card fit at 320 pixels. A later schedule-edit check exposed a stale share link. Changing the schedule now dismisses that link; a regenerated five-day link previewed the correct weekly pace online and offline.
- A custom John plan generated 21 readings. After the focus fix, the preview heading and schedule became visible immediately and the heading received keyboard focus.
- Library archive/restore preserved the plan's 1/7 progress. Notes filtering showed its specific empty state. The JSON export downloaded successfully; reimporting that exact one-record backup kept the existing item without adding or overwriting data.
- Searching Jerusalem returned its marker, confidence, source record, and passage links. Map labels initially covered one another; the fix showed clean dots with labels only on interaction. The 320-pixel art viewer displayed the image and source/license credits; Escape restored focus to its image trigger.
- Today and settings were inspected at phone width. The daily screen no longer repeats its heading or hides the verse below decorative spacing. The first-use strip and its Skip control, Cmd+K, Enter, and Escape were exercised. A complete keyboard-only traversal was not recorded.

## Network-disabled verification

A fresh Chrome for Testing profile saved all 4,985 selected BSB/study/maps/art files (151.4 MB), showed **Ready for offline reading**, and reported 169.9 MB browser usage including the shell. Safari's complete source download and Corey's Chrome confirmation from #72 remain valid baseline evidence as well.

DevTools **Offline** was explicitly enabled; Mac network settings were not changed. Unvisited Micah chapters loaded from the downloaded pack. The centered picker opened Micah 5, and Hebrew word study loaded with Scripture visible. Offline note saving, reload, and archive passed.

The first search-result navigation exposed a real regression: document navigation discarded the query/results. A validated tab-local session now preserves query, filters, pagination offset, and active navigation pane. Seven regression tests cover valid and malformed session data and blocked storage. Study selection is intentionally not serialized.

The reader regression’s production worker **#3** was observed **activated and running** after the explicit update action. With DevTools Offline enabled again:

1. Unvisited Micah 7 loaded from the saved pack.
2. Cmd+K searched G3056; 318 results appeared. Arrow Down and Enter opened Matthew 5:32 with the query and results still visible.
3. A full load and reload of `/bible/bsb/john/3#notes-16` opened Notes at verse 16. This verifies the hydration fix that gives an explicit study deep link precedence over restored navigation.
4. `Offline final QA — John 3:16.` saved, survived reload, and was archived. The earlier pass also verified browser Back and a John 3:16 search jump while offline.
5. Offline was restored to unchecked, DevTools was closed, and an online reload showed the same correct Notes pane beside Scripture.

After the plan-sharing fix, build `jlLL3V-fjYr2ZQHPS7w5y` activated worker **#4**. A regenerated five-day share link decoded and previewed the correct pace with DevTools Offline enabled. The offline plan fallback was then given the same compact workspace styling as its online preview. Final build `i4pia46nPrXJxsFtj501w` activated worker **#5**; the five-day shared preview was opened offline again and its compact layout was verified in a screenshot. Offline was then unchecked and DevTools closed.

Safari's temporary developer preference was restored off earlier. Regular Chrome was restored to No throttling with DevTools closed. Chrome for Testing's responsive mode and offline mode were disabled after checks. [Issue #76](https://github.com/coreyhaines31/scholion-bible/issues/76) is resolved by these direct observations; no manual offline retest is left for Corey.

## Automated verification

ESLint, route type generation/TypeScript, Prettier, 34 web tests, 14 Rust core tests, five pipeline tests, clippy with warnings denied, and actual Rust/WASM integration passed locally. The complete root preview build exited 0 with 4,008 prerendered pages, 97 offline shell assets, and source pack `bb795a7684f6dd11`. The license/hash gate passed 35 source records and 7,396 files.

The SEO crawl initially failed because simplified navigation removed links to Bible and lexicon hubs. Explicit secondary hub links fixed that regression without relaxing eligibility. The final rendered-link audit exited 0: 405 hubs, 16 response samples, all 16,645 eligible candidates reachable, zero orphans/errors, and zero preview sitemap URLs. Exact output: [fluid preview audit](seo/fluid-preview-audit.json).

## Review and limits

The rebuilt walkthrough was opened and visually confirmed in Safari at `https://scholion-review.localhost:1355/review`. The review server is in the **Scholion review · ready to read** Clinch tab. Editorial review (#67) and public release approval (#68) remain separate. No production deployment, main merge, DNS change, or public publication occurred. No physical-device, remote Vercel packaging, Lighthouse, or field Core Web Vitals result is claimed.
