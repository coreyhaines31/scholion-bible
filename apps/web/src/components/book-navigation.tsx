"use client";

import { AppLink as Link } from "./app-link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { books, chapterHref } from "@/lib/model";
import { useMobileNavigation, useWorkspace } from "./workspace-context";

export function BookNavigation() {
  const { passage } = useWorkspace();
  const dismissNavigation = useMobileNavigation();
  const [expanded, setExpanded] = useState<string | undefined>();
  const expandedBook = expanded ?? passage?.book;
  const translation = passage?.translation ?? "bsb";
  return (
    <nav className="book-navigation" aria-label="Books of the Bible">
      {(["OT", "NT"] as const).map((testament) => (
        <details
          key={testament}
          open={
            testament ===
            (books.find((book) => book.slug === passage?.book)?.testament ??
              "NT")
          }
        >
          <summary>
            {testament === "OT" ? "Old Testament" : "New Testament"}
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
                    {Array.from({ length: book.chapters }, (_, index) => (
                      <Link
                        prefetch={false}
                        key={index}
                        href={chapterHref(book.slug, index + 1, translation)}
                        aria-label={`${book.name} ${index + 1}`}
                        aria-current={
                          passage?.book === book.slug &&
                          passage.chapter === index + 1
                            ? "page"
                            : undefined
                        }
                        onClick={(event) => {
                          setExpanded(undefined);
                          dismissNavigation(event);
                        }}
                      >
                        {index + 1}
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
