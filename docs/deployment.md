# Release and hosting

Corey approved the first public website and repository release on 6 December 2026 in the Codex conversation. [Release PR #77](https://github.com/coreyhaines31/scholion-bible/pull/77) merged into `main` at `1b14f8b3d050c1eddaa6df029f3c3ac289e256e7`. That commit was built in an isolated checkout and deployed to [scholionbible.com](https://scholionbible.com) through the authenticated local Vercel CLI. Release evidence and remaining setup are tracked in [#68](https://github.com/coreyhaines31/scholion-bible/issues/68). Deploy production from `main` only.

The prepared `Approved production release` GitHub workflow is manual. It refuses branches other than `main`, runs the checks, builds on Ubuntu with the pinned Rust/WASM toolchain, then sends the prebuilt output to Vercel. This avoids relying on Rust being installed on Vercel’s default build image. The workflow itself has not run: the saved CLI login cannot create its dedicated token (`403: Cannot create tokens for this app`). The `production` environment already requires Corey’s review and permits only `main`; its project and organization secrets are configured. Corey must create the separate token and store it as `VERCEL_TOKEN` before dispatching the workflow.

The Vercel project is **Corey’s Apps / scholion-bible**, with Node 22, Root Directory `apps/web`, and the monorepo commands below. Both the apex and `www` domain are verified; `www` redirects permanently to the apex. Vercel confirmed the Namecheap DNS records match its recommendations. Initial hosted verification runs with indexing disabled, followed by an approved rebuild with indexing enabled. Plans whose source review status is pending remain noindex.

Use `--archive=tgz` with `deploy --prebuilt`: the first unarchived upload failed because its 63,178 files exceeded Vercel’s 15,000-file request limit. The archived retry reached `READY` and assigned the production domains. Do not enable a second automatic Git deployment pipeline.

## One-time setup, after approval

1. Confirm `scholionbible.com` is the purchased domain. Update `canonicalOrigin` in `apps/web/src/lib/seo-policy.ts` before building if it differs.
2. Create a Vercel Next.js project with **Root Directory `apps/web`**, Node 22, Install Command `cd ../.. && npm ci`, and Build Command `cd ../.. && npm run build`. Leave Output Directory at the framework default. Use the CLI workflow rather than automatic Git production deployments; do not also enable a second production pipeline.
3. In Vercel production variables set `SCHOLION_INDEXING=disabled`, `NEXT_PUBLIC_QA_STORAGE=0`, and `NEXT_PUBLIC_REQUIRE_WASM=0`. Leave `NEXT_PUBLIC_TRACERKIT_KEY`, `NEXT_PUBLIC_HEADSTREAM_KEY` and `NEXT_PUBLIC_FATHOM_SITE_ID` empty until the measurement release in #69. See `docs/analytics.md` for the reviewed relay boundary and public account IDs. Never store provider API tokens in public variables.
4. Create a GitHub `production` environment with Corey as its required reviewer. Add `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID` as its encrypted secrets. Restrict deployment branches to `main`. Do not put credentials in issues, commits, or workflow inputs.
5. Approve and merge the release PR from `development` into `main`. Dispatch **Approved production release** from `main` and approve that environment’s deployment.
6. Inspect the deployed reader, Greek/Hebrew study, notes, plans, source credits, response headers, OG image, download package, and one fresh offline installation. Review Vercel function/output sizes and logs. The local build does not establish remote hosting success.
7. Attach the confirmed domain and apply Vercel’s exact DNS records. Verify HTTPS and canonical redirects. Once the public release and editorial content are approved, set `SCHOLION_INDEXING=enabled` in production and rebuild from `main`. Preview builds stay noindex even if the flag is accidentally enabled.
8. Follow #69 for Search Console verification and sitemap submission. Plans marked pending review remain noindex until their review status changes in the curation source.

The deployment sequence follows [Vercel’s official GitHub Actions guide](https://vercel.com/kb/guide/how-can-i-use-github-actions-with-vercel): pull project settings, build, then deploy with `--prebuilt --archive=tgz`. CLI 68.6.0 was used for the first release. The Rust and npm dependency versions remain pinned in the repository.

## Approved release with the local CLI

Until the workflow token is configured, use an isolated checkout of the approved `main` commit. Keep the reviewed local server’s `.next` directory separate. Confirm the checkout matches `origin/main`, then run:

```sh
npx --yes vercel@68.6.0 pull --yes --environment=production --scope coreys-apps --project scholion-bible
npx --yes vercel@68.6.0 build --prod --scope coreys-apps
npm run test:wasm
npx --yes vercel@68.6.0 deploy --prebuilt --archive=tgz --prod --scope coreys-apps
```

The existing login supplies authentication. `.vercel/` is local deployment state and must remain ignored. Never copy its environment files or authentication credentials into source control. Verify Vercel reports `READY`, the production aliases point to the intended deployment, and the real hosted checks pass before reporting a successful release.

## Approved release with a hosted build

When the local Mac cannot hold a complete build, deploy the clean approved `main` checkout with the existing CLI login and let Vercel build it:

```sh
npx --yes vercel@68.6.0 deploy --prod --skip-domain --archive=tgz --project scholion-bible --scope coreys-apps --yes
```

The root prebuild hook installs the repository’s pinned Rust 1.100.1 toolchain and WASM target only inside Vercel’s build environment, using the [official rustup installer](https://rust-lang.org/tools/install/). Local builds and CI keep their existing toolchain setup. The normal license, WASM, SEO, function-size, and offline build gates still run. This path does not require copying the local login into GitHub or creating another credential.

The root `.vercelignore` excludes local caches, private environment files, and generated output. Confirm the source list with `deploy --dry --json` before upload: the hosted build regenerates browser data, server packs, WASM, and the service worker from the pinned inputs. A local working copy’s generated assets must not be uploaded a second time.

The bootstrap and Node build scripts respect `CARGO_HOME`, including Vercel’s `/rust` location. They add its `bin` directory to Cargo child processes and invoke the installed wasm-bindgen by its absolute path, so fresh hosted builds do not depend on a login shell changing `PATH`.

Verify the returned deployment URL before using `vercel promote <deployment-url> --scope coreys-apps` to assign production domains. `--skip-domain` keeps the previous production deployment serving while the build is checked. Do not use `--verify` if it would create a new protection-bypass secret; ordinary public HTTP checks suffice for this production target.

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
