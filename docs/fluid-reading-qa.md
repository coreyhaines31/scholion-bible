# Fluid reading workspace

6 December 2026. Follow-up to the baseline audit in PR #73. Code reviewed locally at `b3db4b151e37ce8c6201d015fabca549be12703b`; preview build `P__AnrMK50WndVVSrtgWv`.

## Interaction direction

Simply My Bible was clicked through directly in Safari: navigation/search share the reader's space, results remain available while following a verse, passage choices are anchored, and comparison changes the existing reading surface. Scholion now uses the same spatial principles with its own identity and source-backed study tools.

Books and search occupy a left column. Study occupies a separate right column with its own scrolling. Phones divide the viewport vertically. Opening navigation or search closes study, so tools do not accumulate over Scripture. Passage, reading-menu, and appearance controls are native nonmodal popovers without a scrim. First-use guidance is an inline, dismissible strip.

## Direct browser observations

Real Safari screenshots were inspected at desktop (about 1,312 CSS pixels), tablet (about 859), and narrow layouts. The narrowest check used Safari's minimum-width window with 175% page zoom, equivalent to about 328 CSS pixels; this is desktop Safari responsive QA, not a physical iPhone test. Light and Dark were inspected. Page zoom was restored afterward.

- A word in John 1 opened Greek study while Scripture reflowed beside it. G3056 showed 331 tokens in 318 verses. Following its occurrence action opened persistent search beside the chapter.
- Selecting Matthew 7:24 from results retained the query/results and opened the passage at the verse. Cmd+K returned focus to search. John 3:16 opened on the first Enter press after fixing the debounce-dependent reference jump.
- Choosing another book in either passage selection or the sidebar revealed chapters without moving the current passage. Choosing a chapter navigated. The narrow header displayed the complete compact `1 Thess 1` reference without ellipsis or overlapping chevrons.
- Notes opened in allocated space. A temporary QA note saved, survived reload, and was then archived. The saved-note selector remained inside its pane after its width fix.
- Appearance opened as a compact control. All four swatches were legible in Dark after correcting their label colors. Theme switching and Escape dismissal worked. Native study/typeface/comparison selects visibly expose dropdown affordances.
- BSB/KJV comparison rendered within the reader. Tablet navigation preserved reading space. Narrow-screen search retained its query and results when following Genesis 1:3; the query stayed available while results scrolled independently.
- The first-use strip was visible and Skip dismissed it. Cmd+K, Enter navigation, and Escape were exercised. A complete keyboard-only traversal and physical-device testing were not recorded for this follow-up.

## Automated verification

ESLint, route type generation/TypeScript, Prettier, 27 web tests, and the actual Rust/WASM integration passed locally. The complete root preview build passed with 4,008 prerendered pages, 97 offline shell assets, and source pack `bb795a7684f6dd11`. The license/hash gate passed 35 source records and 7,396 files.

The rendered-link SEO audit initially failed because simplifying navigation removed paths to the Bible and lexicon hubs. Explicit secondary hub links fixed the regression. The repeat passed: 405 hubs, 16 response samples, all 16,645 eligible candidates reachable, zero orphan routes, zero errors, and zero preview sitemap URLs. No eligibility policy was relaxed.

## Remaining browser check

The new production service worker was activated in Safari and the previously saved BSB/study/maps package remained available. A new network-disabled navigation pass was **not verified**. Safari 26.6.2 exposed no offline simulation in its developer menu; Chrome and Chrome for Testing native controls timed out, and the browser-access host was unavailable. Safari's temporarily enabled developer preference was explicitly restored to off.

[Issue #76](https://github.com/coreyhaines31/scholion-bible/issues/76) contains the exact manual regression steps. PR #75 stays draft until that result is recorded and any failure is addressed. The earlier complete Safari download and Corey's Chrome download confirmation in #72 remain valid for the baseline; they are not presented as verification of this new navigation flow.

Public release, main merge, hosting, and DNS remain pending #68. No production action was performed.
