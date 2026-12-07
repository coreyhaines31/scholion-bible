"use client";

import { useRef, useState } from "react";
import { ArrowLeft, Check, ChevronDown, Search, X } from "lucide-react";
import {
  editionBooks,
  chapterNumbers,
  chapterHref,
  type Book,
  type Translation,
} from "@/lib/model";
import { AppLink } from "./app-link";
import { usePopover } from "./use-popover";
import { compactBookNames } from "@/lib/book-names";

export function PassagePicker({
  book,
  chapter,
  translation,
}: {
  book: Book;
  chapter: number;
  translation: Translation;
}) {
  const books = editionBooks(translation);
  const { id, trigger, content, position } = usePopover("center");
  const [selectedBook, setSelectedBook] = useState(book.slug);
  const [choosingBook, setChoosingBook] = useState(false);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const bookButton = useRef<HTMLButtonElement>(null);
  const targetBook = books.find((item) => item.slug === selectedBook)!;
  const matches = books.filter((item) =>
    item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function chooseBook(slug: string) {
    setSelectedBook(slug);
    setChoosingBook(false);
    requestAnimationFrame(() =>
      bookButton.current?.focus({ preventScroll: true }),
    );
  }
  return (
    <>
      <button
        ref={trigger}
        className="passage-control"
        aria-label={`Choose passage: ${book.name} ${chapter}`}
        popoverTarget={id}
      >
        <span className="passage-label">
          <span className="passage-book-name">
            {book.name} {chapter}
          </span>
          <span className="passage-book-compact" aria-hidden="true">
            {compactBookNames[book.slug] ?? book.name} {chapter}
          </span>
        </span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      <div
        id={id}
        ref={content}
        popover="auto"
        role="dialog"
        aria-label="Choose passage"
        className="reader-popover passage-popover"
        onToggle={(event) => {
          if (event.newState === "open") {
            setSelectedBook(book.slug);
            setChoosingBook(false);
            setQuery("");
          }
          position();
        }}
      >
        <div className="popover-heading">
          {choosingBook && (
            <button
              className="icon-button"
              aria-label="Back to chapters"
              onClick={() => {
                setChoosingBook(false);
                requestAnimationFrame(() => bookButton.current?.focus());
              }}
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <h2>{choosingBook ? "Choose a book" : "Choose a chapter"}</h2>
          <button
            className="icon-button"
            aria-label="Close passage picker"
            onClick={() => content.current?.hidePopover()}
          >
            <X size={18} />
          </button>
        </div>
        {choosingBook ? (
          <>
            <div className="passage-book-search search-form">
              <Search size={17} aria-hidden="true" />
              <input
                ref={input}
                aria-label="Find a book"
                placeholder="Find a book…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && matches[0])
                    chooseBook(matches[0].slug);
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    content.current
                      ?.querySelector<HTMLButtonElement>(".passage-book-choice")
                      ?.focus();
                  }
                }}
              />
            </div>
            <div className="passage-book-list" aria-label="Books">
              {matches.map((item) => (
                <button
                  key={item.slug}
                  className="passage-book-choice"
                  aria-pressed={item.slug === selectedBook}
                  onClick={() => chooseBook(item.slug)}
                >
                  {item.name}
                  {item.slug === selectedBook && (
                    <Check size={15} aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
            {!matches.length && (
              <p className="muted">No books match “{query}”.</p>
            )}
          </>
        ) : (
          <>
            <button
              ref={bookButton}
              className="passage-book-button"
              aria-label={`Change book: ${targetBook.name}`}
              onClick={() => {
                setChoosingBook(true);
                requestAnimationFrame(() => input.current?.focus());
              }}
            >
              {targetBook.name}
              <span>
                Change book <ChevronDown size={14} aria-hidden="true" />
              </span>
            </button>
            <div className="chapter-grid">
              {chapterNumbers(targetBook).map((number) => (
                <AppLink
                  prefetch={false}
                  className="chapter-choice"
                  key={number}
                  href={chapterHref(selectedBook, number, translation)}
                  aria-label={`${targetBook.name} ${number}`}
                  aria-current={
                    selectedBook === book.slug && chapter === number
                      ? "page"
                      : undefined
                  }
                  onClick={() => content.current?.hidePopover()}
                >
                  {number}
                </AppLink>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
