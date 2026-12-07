"use client";

import {
  useRef,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  X,
  BookOpen,
  Ellipsis,
  Shuffle,
} from "lucide-react";
import {
  books,
  chapterHref,
  neighborChapter,
  translations,
  type Book,
  type Chapter,
  type Translation,
  type Verse,
  type LanguageChapter,
} from "@/lib/model";

import { alignedSegments, lexicalId } from "@/lib/study";
import { StudyPanel, type Selection, type StudyTab } from "./study-panel";

import { Appearance } from "./appearance";
import { BookmarkButton } from "./personal-study";
import { useRecords } from "@/lib/use-records";
import type { HighlightRecord } from "@/lib/storage";
import { useWorkspace } from "./workspace-context";

const compactBookNames: Record<string, string> = {
  deuteronomy: "Deut",
  "1-chronicles": "1 Chron",
  "2-chronicles": "2 Chron",
  ecclesiastes: "Eccl",
  "song-of-songs": "Song",
  lamentations: "Lam",
  "1-corinthians": "1 Cor",
  "2-corinthians": "2 Cor",
  philippians: "Phil",
  colossians: "Col",
  "1-thessalonians": "1 Thess",
  "2-thessalonians": "2 Thess",
  revelation: "Rev",
};

export type ReaderProps = {
  book: Book;
  chapter: number;
  translation: Translation;
  chapters: Partial<Record<Translation, Chapter>>;
  language: LanguageChapter;
  intro?: ReactNode;
  homeMode?: boolean;
  offlineMode?: boolean;
  context?: ReactNode;
};
export function Reader({
  book,
  chapter,
  translation,
  chapters,
  language,
  intro,
  homeMode = false,
  offlineMode = false,
  context,
}: ReaderProps) {
  const { setPassage } = useWorkspace();
  useEffect(() => {
    setPassage({ book: book.slug, chapter, translation });
    return () => setPassage(null);
  }, [book.slug, chapter, translation, setPassage]);
  const [parallel, setParallel] = useState<Translation | "">("");
  const [tab, setTab] = useState<StudyTab>("word");
  const { records: highlights } = useRecords<HighlightRecord>("highlight");
  const highlight = (verse: number) =>
    highlights.find(
      (record) =>
        record.book === book.slug &&
        record.chapter === chapter &&
        record.verse === verse,
    )?.color;
  const [selected, setSelected] = useState<Selection | null>(null);
  const wordTrigger = useRef<HTMLElement | null>(null);
  function closeStudy() {
    setSelected(null);
    wordTrigger.current?.focus({ preventScroll: true });
  }
  const openTool = useCallback(
    (tool: StudyTab, verse: number) => {
      const row = language.verses.find((row) => row.verse === verse);
      if (row) {
        setTab(tool);
        setSelected({ verse, token: row.tokens[0] ?? null });
      }
    },
    [language],
  );
  useEffect(() => {
    function fromHash() {
      const match = window.location.hash.match(/^#notes-(\d+)$/);
      if (match) openTool("notes", Number(match[1]));
    }
    const frame = requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [openTool]);
  const picker = useRef<HTMLDialogElement>(null),
    options = useRef<HTMLDialogElement>(null),
    menuTrigger = useRef<HTMLButtonElement>(null);
  function showStudy(trigger: HTMLElement | null) {
    const verse = language.verses.find((row) =>
      row.tokens.some((token) => lexicalId(token)),
    );
    const token = verse?.tokens.find((token) => lexicalId(token));
    if (!verse || !token) return false;
    wordTrigger.current = trigger;
    setTab("word");
    setSelected({ verse: verse.verse, token });
    return true;
  }
  const [selectedBook, setSelectedBook] = useState(book.slug);
  const targetBook = books.find((item) => item.slug === selectedBook)!;
  const previous = neighborChapter(book, chapter, -1),
    next = neighborChapter(book, chapter, 1);
  function verseText(verse: Verse) {
    return (
      <>
        {(verse.text && translation === "bsb"
          ? alignedSegments(
              verse.text,
              language.verses.find((row) => row.verse === verse.verse)
                ?.tokens ?? [],
            ).map((segment, index) => {
              const id = segment.token && lexicalId(segment.token);
              return segment.token && id ? (
                <a
                  key={index}
                  className={`study-word ${tab === "word" && selected?.token?.[0] === segment.token[0] ? "selected" : ""}`}
                  href={`/strongs/${id.toLowerCase()}`}
                  aria-label={`Study ${segment.text}: ${segment.token[2]}`}
                  onClick={(event) => {
                    if (
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;
                    event.preventDefault();
                    wordTrigger.current = event.currentTarget;
                    setTab("word");
                    setSelected({ verse: verse.verse, token: segment.token! });
                  }}
                >
                  {segment.text}
                </a>
              ) : (
                <span key={index}>{segment.text}</span>
              );
            })
          : verse.text) || (
          <span className="source-gap">
            No text at this verse position in {translation.toUpperCase()}.
          </span>
        )}
        {verse.sourceReference && (
          <small className="source-mapping">
            Source: {verse.sourceReference}
          </small>
        )}
        {verse.footnotes?.map((note, index) => (
          <sup
            key={index}
            className="footnote-marker"
            title={typeof note === "string" ? note : JSON.stringify(note)}
            aria-label={`Footnote: ${typeof note === "string" ? note : JSON.stringify(note)}`}
          >
            †
          </sup>
        ))}
      </>
    );
  }
  const primary = chapters[translation]!;
  const available = Object.keys(chapters) as Translation[],
    alternate = available.find((code) => code !== translation);
  return (
    <main id="main-content">
      {intro}
      <div className="reader-bar">
        <div className="passage-controls">
          {previous ? (
            <a
              className="icon-button desktop-only"
              aria-label="Previous chapter"
              href={chapterHref(previous.book, previous.chapter, translation)}
            >
              <ChevronLeft size={20} />
            </a>
          ) : null}
          <button
            className="passage-control"
            aria-label={`Choose passage: ${book.name} ${chapter}`}
            onClick={() => picker.current?.showModal()}
          >
            <span className="passage-label">
              <span className="passage-book-name">{`${book.name} ${chapter}`}</span>
              <span
                className="passage-book-compact"
                aria-hidden="true"
              >{`${compactBookNames[book.slug] ?? book.name} ${chapter}`}</span>
            </span>
            <ChevronDown size={14} aria-hidden="true" />
          </button>
          <label className="select-wrap">
            <span className="sr-only">Bible translation</span>
            <select
              value={translation}
              onChange={(event) => {
                window.location.href = chapterHref(
                  book.slug,
                  chapter,
                  event.target.value as Translation,
                );
              }}
            >
              {(offlineMode ? available : Object.keys(translations)).map(
                (code) => (
                  <option key={code} value={code}>
                    {code.toUpperCase()}
                  </option>
                ),
              )}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </label>
          {next && (
            <a
              className="icon-button desktop-only"
              aria-label="Next chapter"
              href={chapterHref(next.book, next.chapter, translation)}
            >
              <ChevronRight size={20} />
            </a>
          )}
        </div>
        <div className="reader-actions">
          <a
            className="icon-button study-tools-trigger"
            aria-label="Open study tools"
            title="Study tools"
            href="#chapter-study"
            onClick={(event) => {
              if (showStudy(event.currentTarget)) event.preventDefault();
            }}
          >
            <BookOpen size={20} />
          </a>
          <button
            ref={menuTrigger}
            className="icon-button"
            aria-label="Reading menu"
            title="Reading menu"
            onClick={() => options.current?.showModal()}
          >
            <Ellipsis size={20} />
          </button>
        </div>
      </div>
      <div className={`reader-workspace ${selected ? "with-panel" : ""}`}>
        <div className="scripture-scroll">
          <article className={`scripture ${parallel ? "is-parallel" : ""}`}>
            <h1>
              {book.name} {chapter}
            </h1>
            <p className="sr-only">{translations[translation]}</p>
            {parallel ? (
              <>
                <div className="parallel-heading">
                  <span>{translation.toUpperCase()}</span>
                  <label>
                    Compare with{" "}
                    <select
                      aria-label="Comparison translation"
                      value={parallel}
                      onChange={(event) =>
                        setParallel(event.target.value as Translation)
                      }
                    >
                      {available
                        .filter((code) => code !== translation)
                        .map((code) => (
                          <option key={code} value={code}>
                            {code.toUpperCase()}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
                <div className="parallel-verses">
                  {primary.verses.map((verse) => (
                    <div
                      className="parallel-verse"
                      key={verse.verse}
                      id={`v${verse.verse}`}
                      data-highlight={highlight(verse.verse)}
                    >
                      <p className="verse-paragraph">
                        <sup className="verse-number">{verse.verse}</sup>
                        {verseText(verse)}
                      </p>
                      <p className="verse-paragraph">
                        <sup className="verse-number">{verse.verse}</sup>
                        {chapters[parallel]?.verses.find(
                          (row) => row.verse === verse.verse,
                        )?.text || (
                          <span className="source-gap">
                            No text at this position.
                          </span>
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className={book.slug === "psalms" ? "poetry" : ""}>
                {Array.from(
                  { length: Math.ceil(primary.verses.length / 5) },
                  (_, index) => (
                    <p className="verse-paragraph" key={index}>
                      {primary.verses
                        .slice(index * 5, index * 5 + 5)
                        .map((verse) => (
                          <span
                            className="verse-span"
                            key={verse.verse}
                            id={`v${verse.verse}`}
                            data-highlight={highlight(verse.verse)}
                          >
                            <a
                              className="verse-number"
                              href={
                                homeMode
                                  ? chapterHref(
                                      book.slug,
                                      chapter,
                                      translation,
                                      verse.verse,
                                    )
                                  : `#v${verse.verse}`
                              }
                              aria-label={`Verse ${verse.verse}, notes and highlights`}
                              onClick={(event) => {
                                if (
                                  event.metaKey ||
                                  event.ctrlKey ||
                                  event.shiftKey ||
                                  event.altKey
                                )
                                  return;
                                if (homeMode) event.preventDefault();
                                wordTrigger.current = event.currentTarget;
                                openTool("notes", verse.verse);
                              }}
                            >
                              {verse.verse}
                            </a>
                            {verseText(verse)}{" "}
                          </span>
                        ))}
                    </p>
                  ),
                )}
              </div>
            )}
            <nav className="chapter-navigation" aria-label="Chapter navigation">
              {previous ? (
                <a
                  className="button"
                  href={chapterHref(
                    previous.book,
                    previous.chapter,
                    translation,
                  )}
                >
                  <ChevronLeft size={17} />
                  {books.find((item) => item.slug === previous.book)?.name}{" "}
                  {previous.chapter}
                </a>
              ) : (
                <span />
              )}
              <a
                className="text-link"
                href={`/bible/${translation}/${book.slug}`}
              >
                All chapters
              </a>
              {next ? (
                <a
                  className="button"
                  href={chapterHref(next.book, next.chapter, translation)}
                >
                  {books.find((item) => item.slug === next.book)?.name}{" "}
                  {next.chapter}
                  <ChevronRight size={17} />
                </a>
              ) : (
                <span />
              )}
            </nav>
            <p className="source-credit">
              {translation === "bsb"
                ? "Berean Standard Bible. Public domain."
                : translation === "web"
                  ? "World English Bible. Public domain. Source wording preserved."
                  : "King James Version (1769). Public domain in the United States; UK rights differ."}{" "}
              <a href="/credits">Edition & source details</a>.
            </p>
            {context && (
              <details className="chapter-study-disclosure">
                <summary>Study this chapter</summary>
                {context}
              </details>
            )}
          </article>
        </div>
        {selected && (
          <StudyPanel
            book={book.slug}
            chapter={chapter}
            translation={translation}
            tab={tab}
            onTab={setTab}
            reference={`${book.name} ${chapter}`}
            language={language}
            selected={selected}
            onSelect={setSelected}
            onClose={closeStudy}
          />
        )}
      </div>
      <dialog
        ref={options}
        className="reader-menu"
        aria-labelledby="reading-menu-title"
      >
        <div className="dialog-top">
          <h2 id="reading-menu-title">Reading</h2>
          <button
            className="icon-button"
            aria-label="Close reading menu"
            onClick={() => options.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <a
          className="reader-menu-action"
          href="#chapter-study"
          onClick={(event) => {
            options.current?.close();
            if (showStudy(menuTrigger.current)) event.preventDefault();
          }}
        >
          <BookOpen size={18} />
          Study this passage
        </a>
        <BookmarkButton
          book={book.slug}
          chapter={chapter}
          translation={translation}
          label="Bookmark this chapter"
        />
        <button
          className="reader-menu-action"
          disabled={!alternate}
          onClick={() => {
            setParallel(parallel ? "" : (alternate ?? ""));
            options.current?.close();
          }}
        >
          <Columns2 size={18} />
          {parallel ? "Close comparison" : "Compare translations"}
        </button>
        <a
          className="reader-menu-action"
          href={`/?after=${book.slug}.${chapter}`}
        >
          <Shuffle size={18} />
          Open another familiar chapter
        </a>
        <a className="reader-menu-action" href="/today">
          Today’s verse & fact
        </a>
        <a className="reader-menu-action" href="/search">
          Search the Bible
        </a>
        <Appearance label="Reading appearance" />
        <a className="reader-menu-action" href="/settings">
          Offline & settings
        </a>
      </dialog>
      <dialog
        ref={picker}
        className="passage-dialog"
        aria-labelledby="passage-title"
      >
        <div className="dialog-top">
          <h2 id="passage-title">Choose a passage</h2>
          <button
            className="icon-button"
            aria-label="Close passage picker"
            onClick={() => picker.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <label className="field-label" htmlFor="book-select">
          Book
        </label>
        <div className="passage-book-select">
          <select
            id="book-select"
            value={selectedBook}
            onChange={(event) => setSelectedBook(event.target.value)}
          >
            {books.map((item) => (
              <option value={item.slug} key={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </div>
        <div className="chapter-grid">
          {Array.from({ length: targetBook.chapters }, (_, index) => (
            <a
              className="chapter-choice"
              key={index}
              href={chapterHref(selectedBook, index + 1, translation)}
              aria-label={`${targetBook.name} ${index + 1}`}
            >
              {index + 1}
            </a>
          ))}
        </div>
        <a className="text-link" href="/bible">
          Browse every book and translation
        </a>
      </dialog>
    </main>
  );
}
