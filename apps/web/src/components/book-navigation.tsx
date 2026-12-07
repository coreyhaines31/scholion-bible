"use client";

import { AppLink as Link } from "./app-link";
import { books, chapterHref } from "@/lib/model";
import { useWorkspace } from "./workspace-context";

export function BookNavigation() {
  const { passage } = useWorkspace();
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
                <Link
                  prefetch={false}
                  href={chapterHref(
                    book.slug,
                    passage?.book === book.slug ? passage.chapter : 1,
                    translation,
                  )}
                  aria-current={
                    passage?.book === book.slug ? "page" : undefined
                  }
                >
                  {book.name}
                </Link>
                {passage?.book === book.slug && (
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
                          passage.chapter === index + 1 ? "page" : undefined
                        }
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
