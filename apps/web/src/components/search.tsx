"use client";
import { useEffect, useRef, useState } from "react";
import { Search as SearchIcon, ArrowRight, X } from "lucide-react";
import {
  books,
  chapterHref,
  translations,
  type Translation,
} from "@/lib/model";
import type { Reference, SearchPage } from "@/lib/search-fallback";
import { useUrlParameter } from "@/lib/use-url-parameter";
type Result = {
  seq: number;
  key?: string;
  reference?: Reference | null;
  page?: SearchPage;
  error?: string;
  engine?: string;
  milliseconds?: number;
};

export function Search({ initialQuery = "" }: { initialQuery?: string }) {
  const urlQuery = useUrlParameter("q", initialQuery).slice(0, 200);
  const [draft, setQuery] = useState<string | undefined>(undefined),
    [translation, setTranslation] = useState<Translation>("bsb"),
    [scope, setScope] = useState("all"),
    [offset, setOffset] = useState(0),
    [result, setResult] = useState<Result | null>(null),
    [busy, setBusy] = useState(false);
  const query = draft ?? urlQuery;
  const worker = useRef<Worker | null>(null),
    sequence = useRef(0),
    input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const instance = new Worker(
      new URL("../workers/search-worker.ts", import.meta.url),
    );
    worker.current = instance;
    instance.onmessage = (event) => {
      if (event.data.seq === sequence.current) {
        setResult(event.data);
        setBusy(false);
      }
    };
    instance.onerror = () => {
      setResult({
        seq: sequence.current,
        error: "Search couldn’t start. Reload this page to try again.",
      });
      setBusy(false);
    };
    return () => {
      worker.current = null;
      instance.terminate();
    };
  }, []);
  const requestKey = JSON.stringify([query, translation, scope, offset]);
  useEffect(() => {
    const seq = ++sequence.current;
    if (!query.trim()) return;
    const timeout = window.setTimeout(() => {
      setBusy(true);
      const options = {
        offset,
        limit: 40,
        ...(scope === "OT" || scope === "NT"
          ? { testament: scope }
          : scope !== "all"
            ? { book: Number(scope) }
            : {}),
      };
      worker.current?.postMessage({
        seq,
        key: requestKey,
        translation,
        query,
        options,
      });
      const url = new URL(window.location.href);
      url.searchParams.set("q", query);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }, 180);
    return () => window.clearTimeout(timeout);
  }, [query, translation, scope, offset, requestKey]);
  const current =
    result?.key === requestKey || (result?.error && !result.key)
      ? result
      : null;
  const page = current?.page,
    reference = current?.reference,
    active = query.trim().length > 0;
  function changeQuery(value: string) {
    setQuery(value);
    setOffset(0);
    if (!value) {
      setResult(null);
      setBusy(false);
      window.history.replaceState(null, "", "/search");
    }
  }
  return (
    <>
      <form
        className="search-form"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (reference)
            window.location.href = chapterHref(
              books[reference.book - 1].slug,
              reference.chapter,
              translation,
              reference.verse ?? undefined,
            );
        }}
      >
        <label className="sr-only" htmlFor="bible-search">
          Search the Bible
        </label>
        <SearchIcon size={24} className="search-field-icon" />
        <input
          id="bible-search"
          ref={input}
          type="search"
          autoComplete="off"
          maxLength={200}
          value={query}
          placeholder="A passage, a word, a connection…"
          onChange={(event) => changeQuery(event.target.value)}
        />
        {query && (
          <button
            type="button"
            className="icon-button"
            aria-label="Clear search"
            onClick={() => {
              changeQuery("");
              input.current?.focus();
            }}
          >
            <X size={20} />
          </button>
        )}
      </form>
      <div className="search-filters">
        <label>
          Translation{" "}
          <select
            value={translation}
            onChange={(event) => {
              setTranslation(event.target.value as Translation);
              setOffset(0);
            }}
          >
            {Object.keys(translations).map((code) => (
              <option key={code} value={code}>
                {code.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <label>
          Within{" "}
          <select
            value={scope}
            onChange={(event) => {
              setScope(event.target.value);
              setOffset(0);
            }}
          >
            <option value="all">Whole Bible</option>
            <option value="OT">Old Testament</option>
            <option value="NT">New Testament</option>
            {books.map((book) => (
              <option value={book.order} key={book.slug}>
                {book.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!active && (
        <div className="search-intro">
          <p className="eyebrow">A few ways in</p>
          <div className="search-suggestions">
            {[
              "John 3:16",
              "light",
              '"in the beginning"',
              "G3056",
              "H7225",
              "lemma:λόγος",
            ].map((value) => (
              <button
                className="button"
                key={value}
                onClick={() => changeQuery(value)}
              >
                {value}
                <ArrowRight size={16} />
              </button>
            ))}
          </div>
          <details className="search-help">
            <summary>Search tips</summary>
            <p>
              Use quotation marks for a phrase, a minus sign to exclude a word,
              and * for a word beginning. Try <code>love -world book:john</code>
              . Enter a Strong’s ID or <code>lemma:λόγος</code> to follow the
              source language. Lexical results use the Berean alignment even
              when the displayed English translation changes.
            </p>
          </details>
        </div>
      )}
      <div className="search-status" role="status" aria-live="polite">
        {busy && active
          ? "Searching the text…"
          : current?.error && active
            ? current.error
            : page && active
              ? `${page.total.toLocaleString()} ${page.total === 1 ? "verse" : "verses"} · ${translation.toUpperCase()}`
              : ""}
      </div>
      {active && reference && (
        <a
          className="reference-jump"
          href={chapterHref(
            books[reference.book - 1].slug,
            reference.chapter,
            translation,
            reference.verse ?? undefined,
          )}
        >
          <div>
            <span className="eyebrow">Open the passage</span>
            <h2>
              {books[reference.book - 1].name} {reference.chapter}
              {reference.verse ? `:${reference.verse}` : ""}
            </h2>
          </div>
          <ArrowRight size={24} />
        </a>
      )}
      {active && page && (
        <div
          className="search-results"
          data-search-engine={current?.engine}
          aria-busy={busy}
        >
          {page.hits.map((hit) => (
            <a
              key={`${hit.book}.${hit.chapter}.${hit.verse}`}
              className="search-result"
              href={chapterHref(
                books[hit.book - 1].slug,
                hit.chapter,
                translation,
                hit.verse,
              )}
            >
              <div className="result-reference">
                {books[hit.book - 1].name} {hit.chapter}:{hit.verse}
                <span>{translation.toUpperCase()}</span>
              </div>
              <p>
                {hit.text ||
                  "No text at this verse position in this translation."}
              </p>
              {hit.sourceReference && (
                <small className="muted">
                  Source reference: {hit.sourceReference}
                </small>
              )}
            </a>
          ))}
          {page.total === 0 && !reference && !busy && (
            <div className="empty-state">
              <h3>Keep following the thread.</h3>
              <p className="muted">
                No verses match this search. Try a shorter phrase or a wider
                book selection.
              </p>
            </div>
          )}
          {page.total > 40 && (
            <nav className="pagination" aria-label="Search results">
              <button
                className="button"
                disabled={offset === 0 || busy}
                onClick={() => setOffset(Math.max(0, offset - 40))}
              >
                Previous
              </button>
              <span>
                {offset + 1}–{Math.min(offset + 40, page.total)} of{" "}
                {page.total.toLocaleString()}
              </span>
              <button
                className="button"
                disabled={offset + 40 >= page.total || busy}
                onClick={() => setOffset(offset + 40)}
              >
                Next
              </button>
            </nav>
          )}
        </div>
      )}
    </>
  );
}
