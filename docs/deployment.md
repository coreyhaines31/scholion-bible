# Release and hosting

No public deployment has been made. Release approval is tracked in [#68](https://github.com/coreyhaines31/scholion-bible/issues/68). Deploy production from `main` only.

The prepared `Approved production release` GitHub workflow is manual. It refuses branches other than `main`, runs the checks, builds on Ubuntu with the pinned Rust/WASM toolchain, then sends the prebuilt output to Vercel. This avoids relying on Rust being installed on Vercel’s default build image. The workflow has not been run against a Vercel account; remote packaging and domain behavior remain deployment checks.

## One-time setup, after approval

1. Confirm `scholionbible.com` is the purchased domain. Update `canonicalOrigin` in `apps/web/src/lib/seo-policy.ts` before building if it differs.
2. Create a Vercel Next.js project with **Root Directory `apps/web`**, Node 22, Install Command `cd ../.. && npm ci`, and Build Command `cd ../.. && npm run build`. Leave Output Directory at the framework default. Use the CLI workflow rather than automatic Git production deployments; do not also enable a second production pipeline.
3. In Vercel production variables set `SCHOLION_INDEXING=disabled`, `NEXT_PUBLIC_QA_STORAGE=0`, and `NEXT_PUBLIC_REQUIRE_WASM=0`. Leave `NEXT_PUBLIC_FATHOM_SITE_ID` empty until the optional measurement setup in #69. Do not store a Fathom API token in a public variable.
4. Create a GitHub `production` environment with Corey as its required reviewer. Add `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID` as its encrypted secrets. Restrict deployment branches to `main`. Do not put credentials in issues, commits, or workflow inputs.
5. Approve and merge the release PR from `development` into `main`. Dispatch **Approved production release** from `main` and approve that environment’s deployment.
6. Inspect the deployed reader, Greek/Hebrew study, notes, plans, source credits, response headers, OG image, download package, and one fresh offline installation. Review Vercel function/output sizes and logs. The local build does not establish remote hosting success.
7. Attach the confirmed domain and apply Vercel’s exact DNS records. Verify HTTPS and canonical redirects. Once the public release and editorial content are approved, set `SCHOLION_INDEXING=enabled` in production and rebuild from `main`. Preview builds stay noindex even if the flag is accidentally enabled.
8. Follow #69 for Search Console verification and sitemap submission. Plans marked pending review remain noindex until their review status changes in the curation source.

The deployment sequence follows [Vercel’s official GitHub Actions guide](https://vercel.com/kb/guide/how-can-i-use-github-actions-with-vercel): pull project settings, build, then deploy with `--prebuilt`. CLI 68.6.0 was the registry version checked on 6 December 2026. The Rust and npm dependency versions remain pinned in the repository.

## Local production review

Run the complete root `npm run build`, then run Next’s production server from `apps/web` through Portless. The build copies licensed source files, compiles WASM, creates SEO eligibility, renders the chapter pages, and creates the offline shell. `next build` alone omits required pipeline steps.

```sh
npm ci
npm run build
cd apps/web
PORTLESS_PORT=1355 PORTLESS_SYNC_HOSTS=0 portless scholion-review ../../node_modules/.bin/next start
```

Open `https://scholion-review.localhost:1355/review`. The local preview has indexing and analytics disabled. `/review` and `/brand-review` return 404 when `VERCEL_ENV=production`.

To reproduce the crawler policy test locally, build and serve with `VERCEL_ENV=production SCHOLION_INDEXING=enabled`, then run `SEO_AUDIT_INDEXING=enabled npm run seo:audit`. This is a local simulation; it does not deploy or enable indexing on any public host. Stop the owned production server before rebuilding its `.next` output.

## Rollback

Use Vercel’s previous known-good production deployment after approval. Revert the faulty change through the development/release workflow before the next build. Do not delete browser user data or downloaded sources as part of a server rollback. Export/import remains the user’s independent backup mechanism.
