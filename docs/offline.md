# Offline reading

Open **Settings → Save for offline reading** while connected. Choose translations, study tools, and maps/art. Each source file is checked against the pinned SHA-256 and size before it enters the browser cache. Paused or interrupted downloads resume checked files. A completed status is written only after every chosen file is saved.

The production service worker keeps the reader shell, fonts, Rust/WASM, search worker, plan pages, and a fallback reader. Chapters not visited online open from the downloaded JSON. Translation comparison includes only the translations saved on the device. Search uses the selected translation's local corpus; study tools use the local BSB alignment, lexical chunks, cross-references, and commentary. Shared plan URLs are decoded locally. Notes and progress use IndexedDB independently of download caches.

Browser storage can be evicted or cleared. Export personal study from the library for a separate backup. Cached source files can always be downloaded again. Downloads require a secure origin (HTTPS or localhost). Service-worker registration is disabled in development; run the complete root build and a production server to verify offline behavior.

An updated worker waits until the reader chooses **Update the offline reader** in Settings. Versioned caches preserve older open pages. No offline source or personal annotation is uploaded to a server.

If browser cache writes fail, the download stops without recording completion. Previously verified files remain resumable. Settings explains how to retry; the developer console names the source file for diagnosis. After disk cleanup, the complete package passed in a fresh Safari installation observed by the agent. Corey manually repeated the Chrome download with BSB, study tools, and maps/art selected and confirmed “Ready for offline reading.” The earlier Chrome failure and resolved follow-up are documented in #72; disk pressure is a hypothesis rather than a proven browser diagnosis.
