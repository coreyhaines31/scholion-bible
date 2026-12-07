import {
  getCommentary,
  getCrossrefs,
  getLanguage,
  getArt,
  getChapterPlaces,
} from "@/lib/data.server";
import {
  books,
  editions,
  chapterHref,
  referenceTranslation,
  type Translation,
} from "@/lib/model";
import { commentaryExcerpt } from "@/lib/commentary";

export async function ChapterContext({
  book,
  chapter,
  translation,
}: {
  book: string;
  chapter: number;
  translation: Translation;
}) {
  const [commentary, crossrefs, language, art, places] = await Promise.all([
    getCommentary(book, chapter),
    getCrossrefs(book, chapter),
    getLanguage(book, chapter),
    getArt(),
    getChapterPlaces(book, chapter),
  ]);
  const excerpt = commentaryExcerpt(commentary),
    refs = Object.entries(crossrefs.verses)
      .flatMap(([verse, rows]) =>
        rows.slice(0, 2).map((row) => ({ verse, row })),
      )
      .slice(0, 8);
  const strongs = [
    ...new Set(
      language.verses.flatMap((verse) =>
        verse.tokens.flatMap((token) => token[5]),
      ),
    ),
  ].slice(0, 12);
  const works = art.filter((work) =>
    work.passages.some(
      (passage) => passage.bookSlug === book && passage.chapter === chapter,
    ),
  );
  return (
    <section id="chapter-study" className="chapter-context">
      <p className="eyebrow">Stay with the passage</p>
      <h2>Read a little closer.</h2>
      <div className="context-grid">
        <section>
          <h3>Matthew Henry</h3>
          {excerpt && (
            <>
              <p className="source-credit">
                {excerpt.title} · verses {excerpt.startVerse}–{excerpt.endVerse}
              </p>
              <div className="context-prose">
                <p>{excerpt.text}</p>
              </div>
            </>
          )}
          <p className="source-credit">
            Complete Commentary · Public domain. Open Study, then Commentary,
            for the full source section.
          </p>
        </section>
        <section>
          <h3>Connected passages</h3>
          <ul className="context-links">
            {refs.map(({ verse, row }, index) => {
              const targetBook = books[row[0] - 1],
                targetTranslation = referenceTranslation(
                  translation,
                  targetBook.slug,
                  row[1],
                );
              return (
                <li key={index}>
                  <a
                    href={chapterHref(
                      targetBook.slug,
                      row[1],
                      targetTranslation,
                      row[2],
                    )}
                  >
                    {targetBook.name} {row[1]}:{row[2]}
                    {targetTranslation !== translation &&
                      ` (${editions[targetTranslation].abbreviation})`}
                  </a>{" "}
                  <small className="muted">from verse {verse}</small>
                </li>
              );
            })}
          </ul>
          <p className="source-credit">
            OpenBible.info cross-references · CC BY.
          </p>
        </section>
      </div>
      <div className="context-visuals">
        {works.map((work) => (
          <figure key={work.id}>
            <a href="/explore#art">
              <img
                src={`/${work.image}`}
                alt={work.title}
                width={work.width}
                height={work.height}
                loading="lazy"
              />
            </a>
            <figcaption>
              {work.artist} · {work.title} · {work.date}
              <br />
              <a href={work.sourceUrl}>Source</a> ·{" "}
              <a href={work.licenseUrl}>{work.license}</a>
            </figcaption>
          </figure>
        ))}
      </div>
      {places.length > 0 && (
        <section>
          <h3>Places in this chapter</h3>
          <p className="muted">
            {places.map((place) => place.name).join(" · ")}
          </p>
          <a className="text-link" href="/explore">
            Explore the geographic context
          </a>
        </section>
      )}
      <section className="full-commentary">
        <h3>Matthew Henry · complete source sections</h3>
        {commentary.sections.map((section) => (
          <details
            className="commentary-section"
            id={section.id}
            key={section.id}
          >
            <summary>
              {section.title}
              <small>
                Verses {section.startVerse}–{section.endVerse}
              </small>
            </summary>
            <div className="commentary-body">
              {section.paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </details>
        ))}
      </section>
      <h3>Words in this chapter</h3>
      <div className="lexical-links">
        {strongs.map((id) => (
          <a className="pill" key={id} href={`/strongs/${id.toLowerCase()}`}>
            {id}
          </a>
        ))}
      </div>
      <p className="source-credit">
        Berean alignments; <a href="https://www.stepbible.org/">STEP Bible</a>{" "}
        lexicons (CC BY 4.0). <a href="/credits">All sources</a>.
      </p>
    </section>
  );
}
