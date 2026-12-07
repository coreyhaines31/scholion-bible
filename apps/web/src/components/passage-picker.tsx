"use client";

import { useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { books, chapterHref, type Book, type Translation } from "@/lib/model";
import { AppLink } from "./app-link";
import { usePopover } from "./use-popover";

const compactNames: Record<string, string> = {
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
export function PassagePicker({
  book,
  chapter,
  translation,
}: {
  book: Book;
  chapter: number;
  translation: Translation;
}) {
  const { id, trigger, content, position } = usePopover("center");
  const [selectedBook, setSelectedBook] = useState(book.slug);
  const targetBook = books.find((item) => item.slug === selectedBook)!;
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
            {compactNames[book.slug] ?? book.name} {chapter}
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
        onToggle={position}
      >
        <div className="popover-heading">
          <h2>Choose a passage</h2>
          <button
            className="icon-button"
            aria-label="Close passage picker"
            onClick={() => content.current?.hidePopover()}
          >
            <X size={18} />
          </button>
        </div>
        <label className="sr-only" htmlFor={`${id}-book`}>
          Book
        </label>
        <div className="passage-book-select">
          <select
            id={`${id}-book`}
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
            <AppLink
              prefetch={false}
              className="chapter-choice"
              key={index}
              href={chapterHref(selectedBook, index + 1, translation)}
              aria-label={`${targetBook.name} ${index + 1}`}
              aria-current={
                selectedBook === book.slug && chapter === index + 1
                  ? "page"
                  : undefined
              }
              onClick={() => content.current?.hidePopover()}
            >
              {index + 1}
            </AppLink>
          ))}
        </div>
      </div>
    </>
  );
}
