# First visit and daily discovery

The homepage opens directly into the complete BSB reader. Its request-time selection rotates between Genesis 1, John 3, Psalm 23, John 1, Matthew 5, Romans 8, Isaiah 40, and Revelation 21. The “Another chapter” action excludes the current choice. Chapter routes remain stable, and the homepage’s verse links point to the corresponding canonical chapter rather than to a random homepage fragment.

Daily discovery uses a date-based rotation shared by the web app and a possible later extension. The starter curation contains 55 actual BSB verses and 14 passage-backed facts. Selection is deterministic for a UTC date; the card displays that date. There are no generated daily theological claims or bulk fact pages. Every Scripture excerpt is checked against the pinned translation, and facts link to the passages or lexical entries supporting them. This starter curation awaits Corey’s review before launch.

A five-step native dialog introduces reading, original words, personal study, plans, and offline use. It opens only on a first homepage visit, can be skipped with the close button or Escape, and can be replayed from the Quick tour button. The seen preference stays in the browser; QA uses its own key.

The footer explains the name in two sentences and links to the About page. The definition was checked against [Oxford’s reference article on scholia](https://academic.oup.com/reference/62365/reference-article-abstract/571490757) and the [LSJ entry through Logeion](https://www.logeion.org/σχόλιον). The footer copy is an original paraphrase, not an imported dictionary definition.

The later Chrome new-tab idea is tracked in [issue 54](https://github.com/coreyhaines31/scholion-bible/issues/54). It should reuse daily records and chapter links. Whether its annotation card uses personal history, historical commentary, or opt-in shared contributions remains for that later feature.
