"use client";

import { AppLink as Link } from "./app-link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { editionBooks, chapterNumbers, chapterHref } from "@/lib/model";
import { useMobileNavigation, useWorkspace } from "./workspace-context";

export function BookNavigation() {
  const { passage } = useWorkspace();
  const dismissNavigation = useMobileNavigation();
  const [expanded, setExpanded] = useState<string | undefined>();
  const expandedBook = expanded ?? passage?.book;
  const translation = passage?.translation ?? "bsb";
  const books = editionBooks(translation);
  return (
    <nav className="book-navigation" aria-label="Books of the Bible">
      {(["OT", "NT", "DC"] as const)
        .filter((testament) =>
          books.some((book) => book.testament === testament),
        )
        .map((testament) => (
          <details
            key={testament}
            open={
              testament ===
              (books.find((book) => book.slug === passage?.book)?.testament ??
                "NT")
            }
          >
            <summary>
              {testament === "OT"
                ? "Old Testament"
                : testament === "NT"
                  ? "New Testament"
                  : "Additional books"}
            </summary>
            {books
              .filter((book) => book.testament === testament)
              .map((book) => (
                <div key={book.slug}>
                  <button
                    className="navigation-book"
                    aria-expanded={expandedBook === book.slug}
                    onClick={() =>
                      setExpanded(expandedBook === book.slug ? "" : book.slug)
                    }
                    aria-current={
                      passage?.book === book.slug ? "page" : undefined
                    }
                  >
                    {book.name}
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                  {expandedBook === book.slug && (
                    <div
                      className="navigation-chapters"
                      aria-label={`${book.name} chapters`}
                    >
                      {chapterNumbers(book).map((number) => (
                        <Link
                          prefetch={false}
                          key={number}
                          href={chapterHref(book.slug, number, translation)}
                          aria-label={`${book.name} ${number}`}
                          aria-current={
                            passage?.book === book.slug &&
                            passage.chapter === number
                              ? "page"
                              : undefined
                          }
                          onClick={(event) => {
                            setExpanded(undefined);
                            dismissNavigation(event);
                          }}
                        >
                          {number}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
          </details>
        ))}
    </nav>
  );
}
