# Scholion Bible

A free, open-source study Bible. **A closer reading.**

Next.js App Router and TypeScript for the web shell; Rust for references, local search, reading plans and the deterministic data pipeline. No account, paid tier, advertising or third-party Bible API. Native shells can follow later.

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

Production deployment, public repository release and domain/DNS changes require Corey’s review. This working repository is private while the initial build is reviewed.
