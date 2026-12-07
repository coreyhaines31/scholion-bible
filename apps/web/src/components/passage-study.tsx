"use client";
import { useEffect, useState } from "react";
import {
  books,
  chapterHref,
  type CommentaryChapter,
  type CrossRef,
} from "@/lib/model";

export function CrossReferences({ rows }: { rows: CrossRef[] }) {
  return (
    <>
      <p className="eyebrow">Read Scripture with Scripture</p>
      <h3>Connected passages</h3>
      {rows.length ? (
        rows.map((row, index) => (
          <a
            className="occurrence"
            href={chapterHref(books[row[0] - 1].slug, row[1], "bsb", row[2])}
            key={index}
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
          </a>
        ))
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
            {section.title}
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
}: {
  book: string;
  chapter: number;
  verse: number;
  tab: "references" | "commentary";
}) {
  const [result, setResult] = useState<{
    references?: { verses: Record<string, CrossRef[]> };
    commentary?: CommentaryChapter;
    error?: string;
  }>({});
  useEffect(() => {
    const controller = new AbortController();
    Promise.all(
      ["crossrefs", "commentary"].map((category) =>
        fetch(`/data/${category}/${book}/${chapter}.json`, {
          signal: controller.signal,
        }).then((response) => {
          if (!response.ok)
            throw new Error(
              "This study source couldn’t load. Try again when connected, or save the study tools for offline reading.",
            );
          return response.json();
        }),
      ),
    ).then(
      ([references, commentary]) => setResult({ references, commentary }),
      (error) => {
        if (error.name !== "AbortError") setResult({ error: error.message });
      },
    );
    return () => controller.abort();
  }, [book, chapter]);
  if (result.error) return <p role="status">{result.error}</p>;
  if (!result.references || !result.commentary)
    return (
      <p className="muted" role="status">
        Opening the study source…
      </p>
    );
  return tab === "references" ? (
    <CrossReferences rows={result.references.verses[String(verse)] ?? []} />
  ) : (
    <Commentary data={result.commentary} verse={verse} />
  );
}
