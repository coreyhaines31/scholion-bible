# Personal study data

Notes, whole-verse highlights, bookmarks, and plan progress live in IndexedDB. No account or server database is used. Notes are shared across translations by canonical passage; bookmarks retain the selected translation. Unsaved note drafts use localStorage so closing the panel does not discard the draft. Save commits the note to IndexedDB. Drafts are not included in backups until saved.

Updates to plan progress and note conflict detection use read/write transactions. A second note edit from an older snapshot becomes a separate copy instead of overwriting the current text. Tabs refresh through BroadcastChannel and on focus. Archive is reversible; archived records stay in backups.

The library exports JSON or readable Markdown. Markdown includes a complete, base64-encoded restore block after the human-readable notes. Both formats restore the same structured records. Import validates the entire document first: version, strict fields, canonical references, actual plan schedule, dates, progress, IDs, record count, and a 25 MB file limit. Invalid files never begin a write transaction.

Import merges completion for identical plan definitions while retaining the current schedule. Different notes or plan definitions with the same ID become separate imported copies. Current conflicting highlights and bookmarks are kept. The merge is committed in one IndexedDB transaction. Notes are always rendered as text, including markup supplied in an import.

`NEXT_PUBLIC_QA_STORAGE=1` selects an isolated QA database and channel. The normal review/release build uses `0`. Automated tests use fake-indexeddb in memory and never access the browser's real database.

Verification includes Unicode JSON/Markdown round trips, rejected corrupt schedules and unknown fields, concurrent progress updates, conflicting note preservation, reversible archiving, and browser export/import. A native Chrome JSON export containing all four record types was imported back through the file picker: four existing items kept, no duplicates or overwritten text.
