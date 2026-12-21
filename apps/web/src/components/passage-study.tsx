"use client";
import { useEffect, useState } from "react";
import { passageHeading } from "@/lib/commentary";
import {
  books,
  chapterHref,
  referenceTranslation,
  type CommentaryChapter,
  type CrossRef,
  type Translation,
} from "@/lib/model";
import {
  crossrefText,
  loadCommentary,
  loadCrossrefs,
} from "@/lib/study-sources";
import {
  followReference,
  readTrail,
  writeTrail,
  type TrailStop,
} from "@/lib/reference-trail";

function CrossrefRow({
  row,
  from,
  translation,
}: {
  row: CrossRef;
  from: TrailStop;
  translation: Translation;
}) {
  const [text, setText] = useState<string | null>(null),
    slug = books[row[0] - 1].slug,
    edition = referenceTranslation(translation, slug, row[1]);
  useEffect(() => {
    let active = true;
    crossrefText(row, edition).then(
      (value) => {
        if (active) setText(value);
      },
      () => {
        if (active) setText("");
      },
    );
    return () => {
      active = false;
    };
  }, [row, edition]);
  return (
    <a
      className="occurrence crossref"
      href={chapterHref(slug, row[1], edition, row[2])}
      onClick={() =>
        writeTrail(
          followReference(readTrail(), from, {
            book: slug,
            chapter: row[1],
            verse: row[2],
          }),
        )
      }
    >
      <strong>
        {books[row[0] - 1].name} {row[1]}:{row[2]}
        {row[0] !== row[3]
          ? `–${books[row[3] - 1].name} ${row[4]}:${row[5]}`
          : row[1] !== row[4]
            ? `–${row[4]}:${row[5]}`
            : row[2] !== row[5]
              ? `–${row[5]}`
              : ""}
      </strong>
      <small className="reference-votes">{row[6]} votes</small>
      <span className="crossref-text" aria-live="off">
        {text === null ? (
          <span className="muted">…</span>
        ) : text ? (
          text
        ) : (
          <span className="muted">Text not saved for offline reading.</span>
        )}
      </span>
    </a>
  );
}
export function CrossReferences({
  rows,
  from,
  translation,
}: {
  rows: CrossRef[];
  from: TrailStop;
  translation: Translation;
}) {
  const [shown, setShown] = useState(8);
  return (
    <>
      <p className="eyebrow">Read Scripture with Scripture</p>
      <h3>Connected passages</h3>
      {rows.length ? (
        <>
          {rows.slice(0, shown).map((row, index) => (
            <CrossrefRow
              key={index}
              row={row}
              from={from}
              translation={translation}
            />
          ))}
          {rows.length > shown && (
            <button
              className="text-link"
              onClick={() => setShown((count) => count + 12)}
            >
              Show {Math.min(12, rows.length - shown)} more of{" "}
              {rows.length - shown}
            </button>
          )}
          <p className="source-credit">
            Following a reference adds it to your trail at the top of the
            chapter.
          </p>
        </>
      ) : (
        <p className="muted">
          This source has no cross-references recorded for the selected verse.
        </p>
      )}
      <p className="source-credit">
        <a href="https://www.openbible.info/labs/cross-references/">
          OpenBible.info
        </a>
        , CC BY. Mainly based on the Treasury of Scripture Knowledge. Ordered by
        source votes, which express reader associations.
      </p>
    </>
  );
}
export function Commentary({
  data,
  verse,
}: {
  data: CommentaryChapter;
  verse: number;
}) {
  const sections = data.sections.filter(
    (section) => section.startVerse <= verse && section.endVerse >= verse,
  );
  return (
    <>
      <p className="eyebrow">Matthew Henry</p>
      <h3>Complete Commentary</h3>
      <p className="source-credit">
        A historic commentary. Its interpretations and chronology are the
        author’s.
      </p>
      {sections.map((section, index) => (
        <details
          key={section.id}
          className="commentary-section"
          open={index === 0}
        >
          <summary>
            {passageHeading(section)}
            <small>
              Verses {section.startVerse}–{section.endVerse}
            </small>
          </summary>
          <div className="commentary-body">
            {section.paragraphs.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        </details>
      ))}
      {!sections.length && (
        <p className="muted">
          No commentary section is anchored to this verse in the source edition.
        </p>
      )}
      <p className="source-credit">
        Matthew Henry’s Complete Commentary, CrossWire SWORD MHC 2.2 edition.
        Public domain. <a href="/credits">Edition and source</a>.
      </p>
    </>
  );
}
export function PassageStudy({
  book,
  chapter,
  verse,
  tab,
  translation,
}: {
  book: string;
  chapter: number;
  verse: number;
  tab: "references" | "commentary";
  translation: Translation;
}) {
  const [result, setResult] = useState<{
    key: string;
    references?: { verses: Record<string, CrossRef[]> };
    commentary?: CommentaryChapter;
    error?: string;
  }>({ key: "" });
  const key = `${book}.${chapter}`;
  useEffect(() => {
    let active = true;
    Promise.all([
      loadCrossrefs(book, chapter),
      loadCommentary(book, chapter),
    ]).then(
      ([references, commentary]) => {
        if (active) setResult({ key, references, commentary });
      },
      (error: Error) => {
        if (active) setResult({ key, error: error.message });
      },
    );
    return () => {
      active = false;
    };
  }, [book, chapter, key]);
  if (result.key === key && result.error)
    return <p role="status">{result.error}</p>;
  if (result.key !== key || !result.references || !result.commentary)
    return (
      <p className="muted" role="status">
        Opening the study source…
      </p>
    );
  return tab === "references" ? (
    <CrossReferences
      rows={result.references.verses[String(verse)] ?? []}
      from={{ book, chapter, verse }}
      translation={translation}
    />
  ) : (
    <Commentary data={result.commentary} verse={verse} />
  );
}
