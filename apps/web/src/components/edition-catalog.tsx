"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import {
  editions,
  translationIds,
  chapterNumbers,
  chapterHref,
} from "@/lib/model";

export function EditionCatalog() {
  const [query, setQuery] = useState("");
  const matches = translationIds.filter((id) =>
    `${editions[id].title} ${editions[id].abbreviation}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <section
      className="edition-catalog"
      aria-labelledby="edition-catalog-heading"
    >
      <h2 id="edition-catalog-heading">
        {translationIds.length} English editions
      </h2>
      <p className="muted">
        Modern and historical translations, New Testaments, Hebrew Bible
        editions, and editions with additional books. Every source can be read
        free and saved offline.
      </p>
      <div className="search-form">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          aria-label="Filter English editions"
          placeholder="Find a translation…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="edition-cards">
        {matches.map((id) => {
          const edition = editions[id],
            first = edition.books[0];
          return (
            <article key={id} className="edition-card">
              <p className="eyebrow">
                {edition.abbreviation}
                {edition.draft ? " · Draft" : ""}
              </p>
              <h3>
                <a href={`/bible/${id}`}>{edition.title}</a>
              </h3>
              <p className="muted">
                {edition.books.length}{" "}
                {edition.books.length === 1 ? "book" : "books"} ·{" "}
                {edition.chapterCount.toLocaleString()} chapters
              </p>
              <div>
                <a
                  className="text-link"
                  href={chapterHref(first.slug, chapterNumbers(first)[0], id)}
                >
                  Read
                </a>
                <a href={`/bible/${id}#edition-notice`}>Edition & license</a>
              </div>
            </article>
          );
        })}
      </div>
      {!matches.length && <p role="status">No editions match “{query}”.</p>}
    </section>
  );
}
