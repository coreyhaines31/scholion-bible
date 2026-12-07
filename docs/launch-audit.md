# Scholion web v1 launch audit

Audit date: 6 December 2026. This is a private local review, not a public launch. The production release workflow has not been dispatched. Main, DNS, Vercel hosting, public repository publication, and search-engine submission await Corey’s approval in #68.

This records the baseline audit merged in PR #73. The subsequent workspace redesign in PR #75 has its own [fluid reading QA record](fluid-reading-qa.md). Its directly observed Chrome for Testing offline regression pass resolves #76, including preserved search results, notes deep links, and note persistence. The compact utility screens and 320-pixel navigation fixes are recorded there. Baseline measurements below retain their original scope.

## Verification results

| Check                     | Observed result                                                                                                                                                                                                               |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rust                      | `cargo fmt --all --check`, 14 core tests, five pipeline tests, and clippy with warnings denied passed.                                                                                                                        |
| Web                       | Formatting, ESLint, Next route type generation, TypeScript, and 27 tests passed.                                                                                                                                              |
| Actual WASM               | Node V8 integration passed reference parsing, complete-corpus search, source lemmas, plan schedules, sharing, and catch-up. This test invokes the compiled Rust module.                                                       |
| Source gate               | 35 source records and 7,396 files passed attribution, license, path, SHA-256, and source-presence checks. The web pack contains 7,395 assets and is 208.4 MB.                                                                 |
| Production build          | The complete root build passed: imports/validation, Rust/WASM, SEO registry, Next production pages, offline shell. The production-policy build prerendered 4,008 pages.                                                       |
| Production crawler policy | 405 rendered hubs and 16 response samples checked; all 16,645 eligible routes reachable through actual HTML anchors; exactly 16,645 sitemap URLs; zero orphan routes and zero errors. See `seo/production-policy-audit.json`. |
| Preview crawler policy    | Passed on the final normal-storage preview: noindex policy, 405 hubs and 16 samples, all eligible routes reachable, zero sitemap URLs, zero orphan routes, zero errors. See `seo/preview-policy-audit.json`.                  |
| Response security         | Production responses returned CSP, nosniff, frame denial, referrer policy, and disabled camera/microphone/geolocation permissions. No external Bible APIs or hotlinked images/tiles.                                          |
| Dependencies              | Production npm audit found zero reported vulnerabilities. This is a dependency audit, not a penetration test.                                                                                                                 |
| Public publishing         | No production deploy, main merge, DNS change, analytics account creation, or public repository publication performed.                                                                                                         |

## Browser QA

Real Chrome screenshots were inspected for the reader at desktop, 1,024px, 768px tablet, 393px phone, 360px, and 320px widths. The approved C logo sits on the left and opens the sidebar. Passage and translation controls are centered, use matching chevrons, and keep the reference together. Smaller phones use familiar book abbreviations; there is no ellipsis through the passage name. Light and Dark were inspected. The sidebar, reading menu, passage picker, appearance panel, focus order, and Escape dismissal were exercised.

John 3 rendered its full text in a real browser with JavaScript disabled. JavaScript was restored after the check. The reader is server-rendered; interactive tools require JavaScript, while the Scripture does not depend on WASM.

Earlier browser checks exercised BSB Greek/Hebrew word panels and occurrence totals, Matthew Henry, maps/art, plan sharing/import and progress persistence, local Unicode notes/highlights/bookmarks, JSON export/download/import, familiar-chapter rotation, daily content, and all five tour steps. Both Markdown and JSON backup round trips pass automated tests. Chrome blocked a second browser download during the Markdown spot check; its multiple-download permission was not changed, so that download was not recorded as manually verified.

With DevTools set to **Go offline**, the final plan retest loaded an unvisited public plan preview, started it, marked reading one complete, reloaded with 1/7 retained, opened its portable share URL, previewed the imported plan, and saved a separate local plan without overwriting existing progress. The encoded dynamic-route JavaScript chunk fix is verified. An earlier offline run also opened an unvisited John chapter, word study, commentary, and full-corpus Strong’s search. Network access was restored and DevTools closed after testing.

**Full source package: passed in Safari after storage cleanup.** The final normal-storage preview saved all 4,985 selected files (151.4 MB: BSB, study tools, maps and art), showed “Ready for offline reading,” and reported 159.3 MB browser usage including the shell. This was a fresh Safari installation, with checksum verification in the actual download path.

Earlier Chrome downloads stopped with `Cache.put() encountered a network error`; a smaller translation-only retry also failed. No new completion was recorded and verified files stayed resumable. DevTools showed 154 MB cached and a much larger origin quota, ruling out a small configured origin quota. The Mac had 2.5–2.9 GB free and Corey subsequently made about 11 GB available. Disk pressure remains the leading hypothesis rather than a proven Chrome diagnosis. Chrome’s accessibility control then stopped responding, so Corey completed the exact repeat manually: BSB, study tools, and maps/art selected, followed by **Save for offline reading**. He confirmed “Ready for offline reading” in this conversation on 6 December 2026. This Chrome result is user-reported; the Safari result above was directly observed by the agent. The follow-up in #72 is resolved. The failure path has a readable recovery message, source-level console diagnostics, and a regression test proving resumability without false completion.

## Performance and limits

The lazy WASM module is 606,899 bytes raw, 198,265 gzip, and 161,979 Brotli. Warm local production requests measured John 1 at 528,910 HTML bytes / 138,699 gzip and 73 ms, and G3056 at 42,808 HTML bytes / 9,365 gzip and 15 ms. Chapter HTML includes the full source-backed study context and hydration data. The largest traced function was approximately 211.04 MB. These are local measurements, not Lighthouse scores or field Core Web Vitals; remote Vercel packaging and deployed latency remain unverified. Details: `performance-review.json`.

The starter collection has 13 artworks and 19 passage associations, not an image for every chapter. All 1,189 chapters in each of three translations are present on the common verse grid, with documented edition gaps and mappings. Lexical joins with uncertain source alignment remain explicit gaps. Public plan previews remain noindex while their curation is pending review. There are no accounts, sync, audio, or native apps in v1.

## Review and release decisions

- #66: selected C identity, applied and closed.
- #67: Corey reviews the 13 starter artworks, 55 daily verse selections, 14 factual cards, and six reading plans.
- #68: Corey approves the release, domain, main merge, hosting setup, DNS, and public availability.
- #69: post-launch Search Console and optional Fathom setup. Analytics is disabled without an explicit production public site ID. Private/search/plan paths and query data are excluded.
- #72: resolved after storage cleanup, a directly observed complete Safari download, and Corey’s confirmation of the complete Chrome repeat.
- #54 and #57: future Chrome new-tab extension and native Mac/iOS shells.

The browser follow-up is resolved. The production release still awaits the content/release decisions above. See `deployment.md` for the exact main-only workflow and its one-time setup. No production approval is inferred from the earlier instruction to build the app.
