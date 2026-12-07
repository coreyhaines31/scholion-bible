# Scholion Bible

A free, open-source study Bible. **A closer reading.**

Read at [scholionbible.com](https://scholionbible.com).

Next.js App Router and TypeScript for the web shell; Rust for references, local search, reading plans and the deterministic data pipeline. No account, paid tier, advertising or third-party Bible API. The web reader includes 72 compatible English source editions, with BSB as the default, word study, cross-references, Matthew Henry, maps and art, plans, local notes and backups, and selected offline downloads. Edition coverage includes complete and partial Bibles, historical texts, and additional books. Source numbering is preserved where it differs; verse-aligned study tools are available only for compatible passages. Native shells can follow later. See [the English catalog](docs/english-editions.md) for source and reproduction details.

## Development

Node 22 and Rust 1.100.1 are pinned. Install dependencies with `npm ci`. Run `npm run dev` in a dedicated terminal to open `https://scholion.localhost:1355` through Portless.

```sh
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
npm run lint
npm run typecheck
npm test
npm run build
```

## Licenses

Application code is MIT. Bible texts, lexicons, cross-references, commentary, maps, and art remain a collection of separate sources under the licenses in `data/LICENSES` and the source manifest. The code license never replaces a data source license. Only verified public-domain or commercially reusable sources ship. Original editorial content is CC BY 4.0.

The default reader uses off-white Light with Georgia; Sepia, Slate and Dark plus alternate reading typefaces are user preferences. Data import and licensing details are documented with each source.

Corey approved the first public release on 6 December 2026. Production releases come from `main` after review; feature work branches from `development`.

## Review and release

Run the complete `npm run build` before using a production server. Open `/review` for the private walkthrough and `/brand-review` for the selected identity. The logo package is `apps/web/public/brand/scholion-bible-logo-kit.zip`. Both review routes return 404 in Vercel production.

See [deployment](docs/deployment.md), [launch audit](docs/launch-audit.md), [SEO strategy](docs/seo/strategy.md), [content and edition credits](data/LICENSES/README.md), [offline behavior](docs/offline.md), and [personal-data backups](docs/personal-data.md). The manual production workflow builds on GitHub’s pinned Rust toolchain and only publishes from `main` after approval. Its dedicated Vercel token still needs configuration; the first release used the authenticated local CLI.

The starter art collection is 13 works, with explicit credits and passage associations. Many passages have no curated image yet. Public reading-plan previews remain noindex until the editorial review. The Chrome new-tab extension and native Mac/iOS shells are future work tracked in issues #54 and #57.
