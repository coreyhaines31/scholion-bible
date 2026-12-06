# Application boundaries

There are no accounts, server-side note mutations, or third-party Bible APIs. Personal records stay in IndexedDB, with local draft recovery and validated JSON/Markdown backup import. Imports validate the complete document before a transaction; conflicts preserve existing notes and progress. Application rendering uses React text escaping. Structured data escapes `<` before serialization into HTML.

Response headers constrain scripts, fonts, images, workers, forms, frames, and network destinations. Production permits local WASM compilation, while JavaScript eval is permitted only for development tooling. Inline scripts/styles remain allowed for Next.js hydration, the initial appearance setting, and computed map geometry; this is not a nonce-based strict CSP. External analytics destinations are added only when an approved production build explicitly configures Fathom.

The source pipeline checks pinned SHA-256 values and rejects missing or disallowed licenses. Offline downloads verify file bytes and hashes before caching. Code, source data, ODbL fields, and artwork remain separately licensed. Private/share-import states are noindex and excluded from sitemaps; noindex is not access control. Shared plan URLs intentionally contain their plan definition.

The site uses no secret API keys in the browser. Environment examples contain only public feature configuration. Production publication and domain changes remain review steps.
