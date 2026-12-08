# Optional public-page measurement

Analytics stays off in local development and previews. Production can use the existing Fathom-only integration or manage Headstream and Fathom through TracerKit. This follows the product privacy boundary: study data stays in the browser, and installing measurement does not authorize personal profiles or access to notes, plans, searches, or progress.

## Account resources

Created or confirmed December 7, 2026, under the existing provider accounts; no plan upgrade or Stripe connection:

| Service | Scholion resource |
| --- | --- |
| TracerKit | [Scholion](https://tracerkit.com/dashboard/sites/17e1e15a-df6d-48f5-93d7-e2c0107aae50), public key `tk_bBvdtn_JGhYwePgi` |
| Headstream | [scholionbible.com](https://headstream.app/dashboard/settings?site=c5184d77-3bc1-4b08-a74f-0800927b83c2), public key `hs_835b044b82df149410cc430b` |
| Fathom | [Scholion](https://app.usefathom.com/sites/GAFQMCOP), public ID `GAFQMCOP`, private dashboard |

The published TracerKit configuration contains exactly two enabled, unproxied, pageload script tags: Headstream `d2f39b33-dd4b-492b-b7c7-3ae1dbedde0c` and Fathom `2933da78-7fce-4fe4-b192-fce315680ac2`. Both use afterInteractive/head and consent none. Headstream points at the local sanitizing endpoint, permits only the reviewed public paths, and disables heatmaps, outbound links, downloads and not-found capture. Fathom is manual, restricted to the canonical hostname, and honors DNT.

Managed analytics is configured for the canonical production site. Releases go through `development` to `main`; live collector responses and provider dashboards are part of release verification. Loading an SDK alone does not establish pageview delivery.

## Configuration

Managed mode requires all three public production variables and a rebuild:

- `NEXT_PUBLIC_TRACERKIT_KEY`: the Scholion TracerKit site key.
- `NEXT_PUBLIC_HEADSTREAM_KEY`: the Scholion Headstream project key.
- `NEXT_PUBLIC_FATHOM_SITE_ID`: the Scholion Fathom site ID.

`VERCEL_ENV` must be `production`. Without both managed keys, a valid Fathom ID retains the existing Fathom-only behavior. No API token belongs in any public variable. No Stripe integration, recordings, heatmaps, advertisements, form capture, identify calls, or custom events are installed.

In TracerKit configure only `https://in.headstream.app/t.js` and `https://cdn.usefathom.com/script.js`, without first-party script proxying. The application validates the configuration and replaces attributes with its reviewed values. Headstream receives its configured key, the local relay endpoint and public path allowlist, with heatmaps, outbound links, downloads and not-found capture disabled. Fathom uses manual pageviews and honors DNT. The main TracerKit loader has automatic capture off. Arbitrary inline scripts, other destinations and arbitrary tag attributes cannot pass through this configuration relay.

## Data boundary

Only valid canonical reader and lexical paths, discovery, About and credits are eligible. Search, plans (including shared imports), library, settings, daily rotation, review, and unknown paths are excluded. Do Not Track and Global Privacy Control prevent SDK loading and are also honored by the relay. The About paragraph reports the configured mode.

TracerKit and Headstream normally include raw URLs. Here their collector traffic goes through `/api/analytics`, which removes queries, fragments, referring-page paths, identities and unknown properties before export. TracerKit receives opaque IDs and whether the requested tags loaded/fired/failed; Headstream receives pageviews with anonymous browser/session IDs. Cookies and authorization headers are never forwarded. On production Vercel, Headstream can receive the trusted request IP and browser User-Agent for traffic classification. Browser CSP blocks direct requests to these two collectors, preserving the relay boundary.

The Headstream relay preserves the upstream success status and discards its body. TracerKit recognizes Headstream's `202` as delivery; converting it to `204` incorrectly reports a collector error. Tag-health metadata permits only the fixed `via: "collector"` marker and an optional integer HTTP status from 100 through 599. Free-form error messages and arbitrary metadata remain excluded.

Fathom is called with a clean canonical URL and referring origin. Its SDK sends pageviews as images, so configured production permits `https://cdn.usefathom.com` in both `img-src` and `connect-src`. Its SDK separately reads some query parameters, so the integration skips Fathom pageviews whenever the page has a query string. Headstream can still count these eligible visits after relay sanitization. This deliberately makes the providers' totals differ. Fragments are never supplied. No dummy public IDs may be used in live QA.

## Rollout and rollback

Account resource IDs, Search Console ownership and the first real pageviews must be verified before declaring this installed on the live site. Apply production variables and rebuild only with release approval, from `main`. Verify script loading, one public pageview in each provider, public client-side navigation, DNT/GPC, private-route exclusions and the About privacy text. Search Console submission uses the existing canonical sitemap index, not an additional sitemap.

To stop managed tracking immediately, disable its tags in TracerKit. To remove all SDKs, clear all three public variables and rebuild the approved release. Removing only managed keys retains configured Fathom fallback. Keep ownership DNS records when rolling back analytics.

References checked December 7, 2026: [TracerKit installation](https://tracerkit.com/docs/install), [Headstream script](https://headstream.app/docs/install-the-script), [Fathom advanced embed](https://usefathom.com/docs/script/script-advanced), and the currently served SDKs.

## Search Console and verification

The Domain property `sc-domain:scholionbible.com` is verified by its Namecheap root TXT record. On December 7, 2026, the [Sitemaps report](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Ascholionbible.com) already contained `https://scholionbible.com/sitemap.xml`: **Success**, last read December 7, with **49,391 discovered pages** and zero videos. No duplicate submission was made. Discovered pages are not a count of indexed pages.

Local Node 22 production verification on December 7:

- Lint, typecheck and all 57 unit tests passed by exit code, including config sanitization, both collector contracts, private-path/identity stripping, opt-outs, body limits and failure handling.
- The complete root build passed: both 105-source license validations, WASM, SEO eligibility, all 8,177 generated pages, the server-function budget (161,750,874 bytes against 235,929,600), and offline output.
- The production simulation used only synthetic public IDs (`tk_qa_local`, an all-`a` Headstream key and `QAHEARTH`), with indexing enabled. Real account IDs were never used for local QA.
- HTTPS checks confirmed the public privacy disclosure, private noindex pages, canonical sitemap declaration and all 47 canonical shards. CSP allows the requested scripts while keeping the two collectors behind the local relay.
- Aside verified exactly one TracerKit loader on About and zero vendor scripts on fresh library, search, plan-import and settings pages. Desktop/mobile screenshots of the production privacy paragraph were visually inspected.
- HTTPS collector checks returned 204 for DNT/GPC and 403 for a foreign Origin. The initial HTTP harness reached the expected HTTPS redirect; the corrected checks used HTTPS directly. Aside lacks `addInitScript`, so browser-flag simulation was unavailable; opt-out policy and relay behavior were verified by unit/HTTP checks.
- The initial full build failed during prerendering with ENOSPC. Disk Forecast moved only eligible rebuildable output/caches, skipped in-use files, and reclaimed 3.8 GB after Corey approved emptying Trash. The complete build then passed.

The published provider config was checked separately and contains the expected two scripts and privacy attributes. These local checks do not establish live delivery; production verification must also confirm Fathom's image request and Headstream's accepted collector response in a real browser, followed by provider dashboard receipts.

The feature incorporates development through `1498280fb`, including the later SEO and Search Console work. Format, lint, typecheck and all 58 unit tests passed after that merge. The PR CI runs the complete combined pipeline; its checks are the release-review source for the merged snapshot.
