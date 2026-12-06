# Optional measurement

Analytics is disabled unless an approved production build has a valid `NEXT_PUBLIC_FATHOM_SITE_ID`. It never loads in preview builds. There is no public visitor counter.

The Fathom script uses manual pageviews (`data-auto=false`) and honors Do Not Track. Only public reader, lexical, discovery, About, and credits paths are measured. The site sends a clean canonical pathname and referring origin. Search, plans (including shared imports and local progress), library, settings, daily rotation, and review pages are excluded. No note content, search query, fragment, or plan definition is sent by the integration. The About privacy paragraph reflects whether analytics is configured.

Owner setup: create/select Scholion in the existing analytics account, put its public site ID in the Vercel production environment, and rebuild after release approval. Do not use a dummy ID in live QA. Verify the first production pageview, the private-page exclusions, and the privacy text before completing measurement setup. No analytics account or paid service was created in this work.

Implementation reference: [Fathom advanced embed settings](https://usefathom.com/docs/script/script-advanced), checked 6 December 2026.
