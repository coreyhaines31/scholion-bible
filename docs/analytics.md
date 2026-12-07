# Optional public-page measurement

Analytics stays off in local development and previews. Production can use the existing Fathom-only integration or manage Headstream and Fathom through TracerKit. This follows the product privacy boundary: study data stays in the browser, and installing measurement does not authorize personal profiles or access to notes, plans, searches, or progress.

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

Fathom is called with a clean canonical URL and referring origin. Its SDK separately reads some query parameters, so the integration skips Fathom pageviews whenever the page has a query string. Headstream can still count these eligible visits after relay sanitization. This deliberately makes the providers' totals differ. Fragments are never supplied. No dummy public IDs may be used in live QA.

## Rollout and rollback

Account resource IDs, Search Console ownership and the first real pageviews must be verified before declaring this installed on the live site. Apply production variables and rebuild only with release approval, from `main`. Verify script loading, one public pageview in each provider, public client-side navigation, DNT/GPC, private-route exclusions and the About privacy text. Search Console submission uses the existing canonical sitemap index, not an additional sitemap.

To stop managed tracking immediately, disable its tags in TracerKit. To remove all SDKs, clear all three public variables and rebuild the approved release. Removing only managed keys retains configured Fathom fallback. Keep ownership DNS records when rolling back analytics.

References checked December 7, 2026: [TracerKit installation](https://tracerkit.com/docs/install), [Headstream script](https://headstream.app/docs/install-the-script), [Fathom advanced embed](https://usefathom.com/docs/script/script-advanced), and the currently served SDKs.
