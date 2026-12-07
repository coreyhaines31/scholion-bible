# Source licenses

Code is MIT. Data is a collection of independently licensed sources. Each shipped source must have a manifest entry with source/edition, license, attribution, fetch date and SHA-256. Never place non-commercial data or copyrighted translations in fixtures, source, indexes or output. Share-alike datasets remain in separate files.

The gate runs before every production build. `cargo xtask fetch [source-id]` reads `data/sources.lock.json`, uses HTTPS only and verifies approved SHA-256 pins before writing ignored source archives to `data/raw/`. A changed upstream edition fails until its license and checksum are deliberately reviewed.
