"use client";
import { useEffect, useState } from "react";
import { passageHeading } from "@/lib/commentary";
import { overviewWords } from "@/lib/interlinear";
import {
  books,
  chapterHref,
  referenceTranslation,
  translations,
  type CommentaryChapter,
  type CrossRef,
  type PackedToken,
  type Translation,
  type Verse,
} from "@/lib/model";
import { lexicalId } from "@/lib/study";
import {
  crossrefText,
  loadChapter,
  loadCommentary,
  loadCrossrefs,
  verseIn,
} from "@/lib/study-sources";
import { followReference, readTrail, writeTrail } from "@/lib/reference-trail";
import type { StudyTab } from "./study-panel";

function useLoaded<T>(load: (() => Promise<T>) | null, key: string) {
  const [state, setState] = useState<{
    key: string;
    value?: T;
    error?: string;
  }>({ key: "" });
  useEffect(() => {
    if (!load) return;
    let active = true;
    load().then(
      (value) => {
        if (active) setState({ key, value });
      },
      (error: Error) => {
        if (active) setState({ key, error: error.message });
      },
    );
    return () => {
      active = false;
    };
    // `key` identifies the request; `load` is recreated every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state : { key };
}

function excerpt(data: CommentaryChapter, verse: number) {
  const section = data.sections.find(
    (item) => item.startVerse <= verse && item.endVerse >= verse,
  );
  if (!section) return null;
  // Henry quotes the passage ("1 In the beginning…") before commenting on it;
  // what follows the quotation is about these verses, not the book.
  const quoted = section.paragraphs.findIndex((item) => /^\d+\s/.test(item));
  const prose = (from: number) =>
    section.paragraphs
      .slice(from)
      .find((item) => item.length > 60 && !/^\d+\s/.test(item));
  const text = (quoted >= 0 && prose(quoted + 1)) || prose(0);
  if (!text) return null;
  return {
    title: passageHeading(section),
    text:
      text.length > 320
        ? `${text.slice(0, 317).replace(/\s+\S*$/, "")}…`
        : text,
  };
}

function TopReference({
  row,
  from,
  translation,
}: {
  row: CrossRef;
  from: { book: string; chapter: number; verse: number };
  translation: Translation;
}) {
  const slug = books[row[0] - 1].slug,
    edition = referenceTranslation(translation, slug, row[1]);
  const text = useLoaded(
    () => crossrefText(row, edition),
    `${edition}:${row.join(".")}`,
  );
  return (
    <li>
      <a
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
          {row[2] !== row[5] && row[1] === row[4] && row[0] === row[3]
            ? `–${row[5]}`
            : ""}
        </strong>{" "}
        <span className="overview-ref-text">
          {text.value ?? (text.error ? "" : "…")}
        </span>
      </a>
    </li>
  );
}

/** The Study tab: one compact view of everything known about a verse. */
export function StudyOverview({
  book,
  chapter,
  verse,
  label,
  reference,
  translation,
  text,
  tokens,
  alternate,
  onTab,
  onWord,
  onCompare,
}: {
  book: string;
  chapter: number;
  verse: number;
  label: string;
  reference: string;
  translation: Translation;
  text?: Verse;
  tokens: PackedToken[];
  alternate?: Translation;
  onTab: (tab: StudyTab) => void;
  onWord: (token: PackedToken) => void;
  onCompare?: () => void;
}) {
  const sources = useLoaded(
    () =>
      Promise.all([
        loadCrossrefs(book, chapter),
        loadCommentary(book, chapter),
      ]),
    `${book}.${chapter}`,
  );
  const compared = useLoaded(
    alternate ? () => loadChapter(alternate, book, chapter) : null,
    `${alternate}:${book}.${chapter}`,
  );
  const [expanded, setExpanded] = useState(false);
  const { all, preview } = overviewWords(tokens);
  const words = expanded ? all : preview;
  const [references, commentary] = sources.value ?? [];
  const rows = references?.verses[String(verse)] ?? [],
    henry = commentary ? excerpt(commentary, verse) : null,
    other = compared.value && verseIn(compared.value, label);
  return (
    <div className="study-overview">
      <section aria-labelledby="overview-verse">
        <h3 id="overview-verse" className="overview-reference">
          {reference}:{label} <small>{translation.toUpperCase()}</small>
        </h3>
        <p className="overview-text">
          {text?.text || (
            <span className="muted">No text at this verse position.</span>
          )}
        </p>
      </section>

      <section aria-labelledby="overview-words">
        <h4 id="overview-words">Words in this verse</h4>
        {words.length ? (
          <ul className="word-chips">
            {words.map((token) => (
              <li key={token[0]}>
                <button
                  className="word-chip"
                  title={`Strong’s ${lexicalId(token)}`}
                  onClick={() => onWord(token)}
                  aria-label={`Study ${token[2]}, ${lexicalId(token)}: ${token[6] || token[3]}`}
                >
                  <span
                    lang={token[12] === "greek" ? "grc" : "he"}
                    dir={token[12] === "greek" ? "ltr" : "rtl"}
                    className="word-chip-original"
                  >
                    {token[2]}
                  </span>
                  <span className="word-chip-gloss">
                    {token[6] || token[3]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="quiet-note">
            No original-language words are aligned to this verse.
          </p>
        )}
        {all.length > preview.length && (
          <button
            className="text-link"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Show fewer words" : `Show all ${all.length} words`}
          </button>
        )}
      </section>

      <section aria-labelledby="overview-henry">
        <h4 id="overview-henry">Matthew Henry</h4>
        {sources.error ? (
          <p className="quiet-note">{sources.error}</p>
        ) : !commentary ? (
          <p className="quiet-note" role="status">
            Opening the commentary…
          </p>
        ) : henry ? (
          <>
            <p className="overview-excerpt">
              <em>{henry.title}</em> {henry.text}
            </p>
            <button className="text-link" onClick={() => onTab("commentary")}>
              Read full commentary
            </button>
          </>
        ) : (
          <p className="quiet-note">
            No commentary section is anchored to this verse.
          </p>
        )}
      </section>

      {alternate && (
        <details className="overview-edition">
          <summary>
            Compare with {translations[alternate].replace(/^The /, "")}
          </summary>
          {compared.error ? (
            <p className="quiet-note">{compared.error}</p>
          ) : !compared.value ? (
            <p className="quiet-note" role="status">
              Opening {alternate.toUpperCase()}…
            </p>
          ) : other?.text ? (
            <p className="overview-compare">{other.text}</p>
          ) : (
            <p className="quiet-note">
              {alternate.toUpperCase()} has no text at this position.
            </p>
          )}
          {onCompare && (
            <button className="text-link" onClick={onCompare}>
              Compare the chapter side by side
            </button>
          )}
        </details>
      )}

      <section aria-labelledby="overview-references">
        <h4 id="overview-references">Connected passages</h4>
        {sources.error ? null : !references ? (
          <p className="quiet-note" role="status">
            Opening cross-references…
          </p>
        ) : rows.length ? (
          <>
            <ul className="overview-references">
              {rows.slice(0, 3).map((row, index) => (
                <TopReference
                  key={index}
                  row={row}
                  from={{ book, chapter, verse }}
                  translation={translation}
                />
              ))}
            </ul>
            <button className="text-link" onClick={() => onTab("references")}>
              {rows.length > 3
                ? `See all ${rows.length} references`
                : "Open References"}
            </button>
          </>
        ) : (
          <p className="quiet-note">
            No cross-references are recorded for this verse.
          </p>
        )}
      </section>
      <p className="source-credit">
        Sources: Berean alignment and STEP lexicon, Matthew Henry (public
        domain), OpenBible.info cross-references (CC BY).
      </p>
    </div>
  );
}
