# Personal study data

Notes, whole-verse highlights, bookmarks, named collections, and plan progress live in IndexedDB. No account or server database is used. Notes are shared across translations by canonical passage; bookmarks retain the selected translation. Unsaved note drafts use localStorage so closing the panel does not discard the draft. Save commits the note to IndexedDB. Drafts are not included in backups until saved.

Collections are `collection` records in the same store. Each holds a name and up to 500 items: a verse, a word (Strong's number with its verse), a saved note (by ID), or a reference trail. Adding or removing an item is a read/write transaction, so two tabs adding at once keep both items. Archiving a collection is reversible; deleting permanently is offered only from the archive and never deletes the verses, notes, or words it points to.

Updates to plan progress, collections, and note conflict detection use read/write transactions. A second note edit from an older snapshot becomes a separate copy instead of overwriting the current text. Tabs refresh through BroadcastChannel and on focus. Archive is reversible; archived records stay in backups.

The library exports JSON or readable Markdown. Markdown includes a complete, base64-encoded restore block after the human-readable notes. Both formats restore the same structured records. Import validates the entire document first: version, strict fields, canonical references, actual plan schedule, dates, progress, IDs, record count, and a 25 MB file limit. Invalid files never begin a write transaction.

Collections did not change the backup format: it is still version 1, and backups made before collections existed import unchanged. Collection records and every item are validated as strictly as other records (known fields, real passages and anchors, Strong's numbers, note IDs, no duplicate items). A backup that contains collections cannot be imported by an older Scholion build, which rejects the unknown record type without writing anything.

Import merges completion for identical plan definitions while retaining the current schedule. An imported collection with the same ID as an existing one keeps the current name and adds the items it lacks. Different notes or plan definitions with the same ID become separate imported copies. Current conflicting highlights and bookmarks are kept. The merge is committed in one IndexedDB transaction. Notes are always rendered as text, including markup supplied in an import.

Two small reading aids use browser storage outside IndexedDB and are not part of backups. The last reading position (book, chapter, verse, edition, time) is a validated localStorage record that the opening page offers as “Continue reading”; dismissing it hides that position until the reader moves on. The trail of followed cross-references is validated tab-local session storage and disappears with the tab. Neither holds note text. Blocked storage simply turns both off.

`NEXT_PUBLIC_QA_STORAGE=1` selects an isolated QA database and channel. The normal review/release build uses `0`. Automated tests use fake-indexeddb in memory and never access the browser's real database.

Verification includes Unicode JSON/Markdown round trips, rejected corrupt schedules and unknown fields, concurrent progress updates, conflicting note preservation, reversible archiving, and browser export/import. A native Chrome JSON export containing all four record types was imported back through the file picker: four existing items kept, no duplicates or overwritten text.
